import { randomUUID } from "node:crypto";
import type { ErrorRequestHandler, NextFunction } from "express";
import { ZodError } from "zod";
import { logger } from "../lib/logger.js";

type ApiErrorOptions = {
    cause?: unknown;
    details?: unknown;
    response?: Record<string, unknown>;
};

export class ApiError extends Error {
    readonly statusCode: number;
    readonly code: string;
    readonly details?: unknown;
    readonly response?: Record<string, unknown>;

    constructor(
        statusCode: number,
        message: string,
        code: string,
        options: ApiErrorOptions = {}
    ) {
        super(message, { cause: options.cause });
        this.name = "ApiError";
        this.statusCode = statusCode;
        this.code = code;
        this.details = options.details;
        this.response = options.response;
    }
}

export function raiseApiError(
    next: NextFunction,
    statusCode: number,
    message: string,
    code: string,
    details?: unknown
): void {
    next(new ApiError(statusCode, message, code, { details }));
}

export function forwardApiError(
    next: NextFunction,
    error: unknown,
    publicMessage: string
): void {
    next(
        new ApiError(500, publicMessage, "INTERNAL_SERVER_ERROR", {
            cause: error,
        })
    );
}

type MappedError = {
    statusCode: number;
    code: string;
    message: string;
};

function getApiError(error: unknown): ApiError | undefined {
    let current = error;
    const visited = new Set<unknown>();

    while (current && !visited.has(current)) {
        visited.add(current);
        if (current instanceof ApiError) {
            return current;
        }
        current =
            current instanceof Error
                ? current.cause
                : undefined;
    }

    return undefined;
}

function getRootCause(error: unknown): unknown {
    let current = error;
    const visited = new Set<unknown>();

    while (
        current instanceof Error &&
        current.cause !== undefined &&
        !visited.has(current)
    ) {
        visited.add(current);
        current = current.cause;
    }

    return current;
}

function mapError(error: unknown, apiError?: ApiError): MappedError {
    const rootCause = getRootCause(error);

    if (rootCause instanceof ZodError) {
        return {
            statusCode: 400,
            code: "VALIDATION_ERROR",
            message: apiError?.message ?? "Request validation failed",
        };
    }

    const errorRecord =
        rootCause && typeof rootCause === "object"
            ? rootCause as Record<string, unknown>
            : undefined;
    const prismaCode =
        typeof errorRecord?.code === "string"
            ? errorRecord.code
            : undefined;

    if (prismaCode === "P2002") {
        return {
            statusCode: 409,
            code: "CONFLICT",
            message: "A record with the provided value already exists.",
        };
    }

    if (prismaCode === "P2003" || prismaCode === "P2014") {
        return {
            statusCode: 409,
            code: "CONFLICT",
            message: "The operation conflicts with related data.",
        };
    }

    if (prismaCode === "P2025") {
        return {
            statusCode: 404,
            code: "NOT_FOUND",
            message: "The requested resource was not found.",
        };
    }

    if (
        ["P1000", "P1001", "P1002", "P1008", "P1017"].includes(prismaCode ?? "")
    ) {
        return {
            statusCode: 503,
            code: "SERVICE_UNAVAILABLE",
            message: "Database temporarily unavailable.",
        };
    }

    if (rootCause instanceof SyntaxError && "type" in rootCause) {
        const parserError = rootCause as SyntaxError & { type?: string };
        if (parserError.type === "entity.parse.failed") {
            return {
                statusCode: 400,
                code: "INVALID_JSON",
                message: "Invalid JSON request body.",
            };
        }
    }

    if (
        rootCause &&
        typeof rootCause === "object" &&
        "type" in rootCause &&
        rootCause.type === "entity.too.large"
    ) {
        return {
            statusCode: 413,
            code: "PAYLOAD_TOO_LARGE",
            message: "Request body is too large.",
        };
    }

    if (
        rootCause instanceof Error &&
        ["JsonWebTokenError", "TokenExpiredError", "NotBeforeError"].includes(rootCause.name)
    ) {
        return {
            statusCode: 401,
            code: "UNAUTHORIZED",
            message: "Invalid or expired token.",
        };
    }

    if (apiError) {
        return {
            statusCode: apiError.statusCode,
            code: apiError.code,
            message: apiError.message,
        };
    }

    return {
        statusCode: 500,
        code: "INTERNAL_SERVER_ERROR",
        message: "Internal server error.",
    };
}

export const errorHandler: ErrorRequestHandler = (
    error: unknown,
    req,
    res,
    next
) => {
    if (res.headersSent) {
        return next(error);
    }

    const apiError = getApiError(error);
    const mapped = mapError(error, apiError);
    const rootCause = getRootCause(error);
    const requestId = randomUUID();

    res.setHeader("X-Request-Id", requestId);
    const logFields = {
        event: "http.request.error",
        requestId,
        method: req.method,
        path: req.path,
        statusCode: mapped.statusCode,
        errorCode: mapped.code,
        errorType: rootCause instanceof Error ? rootCause.name : typeof rootCause,
    };

    if (mapped.statusCode >= 500) {
        logger.error(logFields, "HTTP request failed");
    } else {
        logger.warn(logFields, "HTTP request rejected");
    }

    const body = {
        ...apiError?.response,
        error: mapped.message,
        code: mapped.code,
        requestId,
        ...(rootCause instanceof ZodError
            ? {
                details: rootCause.issues.map(({ code, path, message }) => ({
                    code,
                    path,
                    message,
                })),
            }
            : apiError?.details !== undefined
                ? { details: apiError.details }
                : {}),
    };

    return res.status(mapped.statusCode).json(body);
};
