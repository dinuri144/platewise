import express from "express";
import request from "supertest";
import { z } from "zod";
import { logger } from "../../src/lib/logger.js";
import {
    ApiError,
    errorHandler,
} from "../../src/middleware/errorHandler.js";

function appWithError(error: unknown) {
    const app = express();
    app.get("/", (_req, _res, next) => next(error));
    app.use(errorHandler);
    return app;
}

describe("central error handler", () => {
    it("returns a consistent forbidden response and request ID", async () => {
        const logSpy = jest.spyOn(logger, "warn").mockImplementation(() => undefined);
        const response = await request(
            appWithError(new ApiError(403, "Forbidden", "FORBIDDEN"))
        ).get("/");

        expect(response.status).toBe(403);
        expect(response.headers["x-request-id"]).toBe(response.body.requestId);
        expect(response.body).toMatchObject({
            error: "Forbidden",
            code: "FORBIDDEN",
        });
        expect(logSpy).toHaveBeenCalledWith(
            expect.objectContaining({
                event: "http.request.error",
                statusCode: 403,
                errorCode: "FORBIDDEN",
            }),
            "HTTP request rejected"
        );
    });

    it("maps Prisma unique conflicts without returning database metadata", async () => {
        const secret = "db-connection-secret";
        const prismaError = Object.assign(new Error(secret), {
            code: "P2002",
            meta: { target: ["email"], connectionString: secret },
        });
        const response = await request(
            appWithError(
                new ApiError(500, "Registration failed", "INTERNAL_SERVER_ERROR", {
                    cause: prismaError,
                })
            )
        ).get("/");

        expect(response.status).toBe(409);
        expect(response.body).toMatchObject({
            error: "A record with the provided value already exists.",
            code: "CONFLICT",
        });
        expect(JSON.stringify(response.body)).not.toContain(secret);
    });

    it("maps missing Prisma records to not found", async () => {
        const response = await request(
            appWithError(
                Object.assign(new Error("internal database details"), {
                    code: "P2025",
                })
            )
        ).get("/");

        expect(response.status).toBe(404);
        expect(response.body).toMatchObject({
            error: "The requested resource was not found.",
            code: "NOT_FOUND",
        });
    });

    it("returns safe validation details without echoing invalid input", async () => {
        const input = "do-not-echo-this-password";
        const parsed = z.object({ password: z.number() }).safeParse({ password: input });
        if (parsed.success) {
            throw new Error("Expected validation to fail.");
        }

        const response = await request(appWithError(parsed.error)).get("/");

        expect(response.status).toBe(400);
        expect(response.body.code).toBe("VALIDATION_ERROR");
        expect(response.body.details).toEqual([
            expect.objectContaining({ path: ["password"] }),
        ]);
        expect(JSON.stringify(response.body)).not.toContain(input);
    });

    it("hides unexpected error messages and logs only safe metadata", async () => {
        const secret = "apiKey=do-not-log-this";
        const logSpy = jest.spyOn(logger, "error").mockImplementation(() => undefined);
        const response = await request(
            appWithError(new Error(secret))
        ).get("/");

        expect(response.status).toBe(500);
        expect(response.body).toMatchObject({
            error: "Internal server error.",
            code: "INTERNAL_SERVER_ERROR",
        });
        expect(JSON.stringify(response.body)).not.toContain(secret);
        expect(JSON.stringify(logSpy.mock.calls)).not.toContain(secret);
    });
});
