import request from "supertest";
import app from "../../src/app.js";

describe("OpenAPI documentation endpoints", () => {
    it("serves an OpenAPI 3 specification covering the registered API routes", async () => {
        const response = await request(app).get("/api/docs.json");

        expect(response.status).toBe(200);
        expect(response.body.openapi).toMatch(/^3\.0\./);
        expect(response.body.components.securitySchemes.bearerAuth).toMatchObject({
            type: "http",
            scheme: "bearer",
            bearerFormat: "JWT",
        });
        expect(response.body.paths).toEqual(
            expect.objectContaining({
                "/api/health": expect.objectContaining({ get: expect.any(Object) }),
                "/api/auth/register": expect.objectContaining({ post: expect.any(Object) }),
                "/api/profile": expect.objectContaining({ get: expect.any(Object), put: expect.any(Object) }),
                "/api/food-logs": expect.objectContaining({ post: expect.any(Object) }),
                "/api/pantry/{id}": expect.objectContaining({ put: expect.any(Object), delete: expect.any(Object) }),
                "/api/recipes": expect.objectContaining({ get: expect.any(Object) }),
                "/api/shopping-list/generate": expect.objectContaining({ post: expect.any(Object) }),
                "/api/ai-insights/weekly": expect.objectContaining({ post: expect.any(Object) }),
            })
        );
        expect(response.text).not.toMatch(/api[_-]?key|database[_-]?url|secret/i);
    });

    it("serves the Swagger UI HTML", async () => {
        const response = await request(app).get("/api/docs/");

        expect(response.status).toBe(200);
        expect(response.headers["content-type"]).toMatch(/text\/html/);
        expect(response.text).toContain("swagger-ui");
    });
});
