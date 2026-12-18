import request from "supertest";
import app from "../../src/app.js";
import { logger } from "../../src/lib/logger.js";
import { prismaMock } from "../helpers/mockPrisma";
import { authHeaders } from "../helpers/auth";

describe("central API error handling", () => {
    it("returns a structured 400 for malformed JSON", async () => {
        const response = await request(app)
            .post("/api/auth/login")
            .set("Content-Type", "application/json")
            .send('{"email":');

        expect(response.status).toBe(400);
        expect(response.body).toMatchObject({
            error: "Invalid JSON request body.",
            code: "INVALID_JSON",
        });
        expect(response.headers["x-request-id"]).toBe(response.body.requestId);
    });

    it("maps a registration unique-constraint race to a conflict", async () => {
        prismaMock.user.findUnique.mockResolvedValue(null);
        prismaMock.user.create.mockRejectedValue(
            Object.assign(new Error("postgres://user:secret@db.internal/app"), {
                code: "P2002",
                meta: { target: ["email"] },
            })
        );

        const response = await request(app)
            .post("/api/auth/register")
            .send({ email: "existing@example.test", password: "password1" });

        expect(response.status).toBe(409);
        expect(response.body).toMatchObject({
            error: "A record with the provided value already exists.",
            code: "CONFLICT",
        });
        expect(JSON.stringify(response.body)).not.toContain("db.internal");
    });

    it("returns the route's safe fallback message without logging error details", async () => {
        const secret = "password=must-not-be-logged";
        const logSpy = jest.spyOn(logger, "error").mockImplementation(() => undefined);
        prismaMock.profile.findUnique.mockRejectedValue(new Error(secret));

        const response = await request(app)
            .get("/api/profile")
            .set(authHeaders());

        expect(response.status).toBe(500);
        expect(response.body).toMatchObject({
            error: "Failed to load profile",
            code: "INTERNAL_SERVER_ERROR",
        });
        expect(JSON.stringify(response.body)).not.toContain(secret);
        expect(JSON.stringify(logSpy.mock.calls)).not.toContain(secret);
    });

    it("returns a consistent structured response for unknown routes", async () => {
        const response = await request(app).get("/api/unknown-route");

        expect(response.status).toBe(404);
        expect(response.body).toMatchObject({
            error: "Route not found.",
            code: "NOT_FOUND",
        });
    });
});
