import { Request, Response, NextFunction } from "express";
import jwt from "jsonwebtoken";
import { ApiError } from "./errorHandler.js";

export type AuthPayload = {
    userId: string;
    email: string;
};

export interface AuthRequest extends Request {
    user?: AuthPayload;
}

export function requireAuth(req: AuthRequest, _res: Response, next: NextFunction): void {
    const header = req.headers.authorization || "";
    const token = header.startsWith("Bearer ") ? header.slice(7) : null;

    if (!token) {
        next(new ApiError(401, "Unauthorized", "UNAUTHORIZED"));
        return;
    }

    const secret = process.env.JWT_SECRET;
    if (!secret) {
        next(
            new ApiError(
                500,
                "Authentication is not configured.",
                "INTERNAL_SERVER_ERROR"
            )
        );
        return;
    }

    try {
        const payload = jwt.verify(token, secret) as AuthPayload;
        req.user = { userId: payload.userId, email: payload.email };
        next();
    } catch (error) {
        next(
            new ApiError(401, "Invalid or expired token", "UNAUTHORIZED", {
                cause: error,
            })
        );
    }
}