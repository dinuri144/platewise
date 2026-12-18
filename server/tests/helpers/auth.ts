import jwt from "jsonwebtoken";

export function authorization(userId = "user-1"): string {
    const secret = process.env.JWT_SECRET;
    if (!secret) {
        throw new Error("JWT_SECRET must be set by the test setup.");
    }

    return `Bearer ${jwt.sign(
        { userId, email: `${userId}@example.test` },
        secret
    )}`;
}

export function authHeaders(userId = "user-1") {
    return { Authorization: authorization(userId) };
}
