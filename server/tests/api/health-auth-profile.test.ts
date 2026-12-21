import bcrypt from "bcryptjs";
import request from "supertest";
import app from "../../src/app.js";
import { prismaMock } from "../helpers/mockPrisma";
import { authHeaders } from "../helpers/auth";

describe("health endpoint", () => {
    it("reports a healthy database", async () => {
        prismaMock.user.count.mockResolvedValue(1);

        const response = await request(app).get("/api/health");

        expect(response.status).toBe(200);
        expect(response.body).toEqual({
            ok: true,
            db: "connected",
            service: "platewise-api",
        });
    });

    it("returns a sanitized database failure response when Prisma rejects", async () => {
        prismaMock.user.count.mockRejectedValue(
            Object.assign(new Error("postgres://user:secret@db.internal/app"), {
                code: "P1001",
                meta: { target: "test-db", connectionString: "sensitive-url" },
            })
        );

        const response = await request(app).get("/api/health");

        expect(response.status).toBe(503);
        expect(response.body).toMatchObject({
            ok: false,
            db: "error",
            message: "Database unavailable",
            error: "Database temporarily unavailable.",
            code: "SERVICE_UNAVAILABLE",
        });
        expect(JSON.stringify(response.body)).not.toContain("sensitive-url");
        expect(JSON.stringify(response.body)).not.toContain("db.internal");
    });
});

describe("authentication routes", () => {
    it("validates registration email and password", async () => {
        const invalidEmail = await request(app)
            .post("/api/auth/register")
            .send({ email: "not-an-email", password: "password1" });
        const shortPassword = await request(app)
            .post("/api/auth/register")
            .send({ email: "new@example.test", password: "12345" });

        expect(invalidEmail.status).toBe(400);
        expect(shortPassword.status).toBe(400);
        expect(prismaMock.user.create).not.toHaveBeenCalled();
    });

    it("rejects a duplicate email", async () => {
        prismaMock.user.findUnique.mockResolvedValue({ id: "existing" });

        const response = await request(app)
            .post("/api/auth/register")
            .send({ email: "existing@example.test", password: "password1" });

        expect(response.status).toBe(409);
        expect(prismaMock.user.create).not.toHaveBeenCalled();
    });

    it("registers without a username, hashes the password, and returns a token", async () => {
        const createdUser = {
            id: "user-1",
            email: "new@example.test",
            createdAt: new Date("2026-01-01T00:00:00.000Z"),
        };
        prismaMock.user.findUnique.mockResolvedValue(null);
        prismaMock.user.create.mockResolvedValue(createdUser);

        const response = await request(app)
            .post("/api/auth/register")
            .send({ email: createdUser.email, password: "password1" });

        expect(response.status).toBe(201);
        expect(response.body).toMatchObject({
            user: { id: createdUser.id, email: createdUser.email },
            profile: null,
            onboardingComplete: false,
        });
        expect(typeof response.body.token).toBe("string");

        const createArgs = prismaMock.user.create.mock.calls[0][0];
        expect(createArgs.data.email).toBe(createdUser.email);
        expect(createArgs.data.username).toBeUndefined();
        await expect(
            bcrypt.compare("password1", createArgs.data.passwordHash)
        ).resolves.toBe(true);
    });

    it("rejects malformed login input and incorrect credentials", async () => {
        const invalidBody = await request(app)
            .post("/api/auth/login")
            .send({ email: "bad", password: "" });

        prismaMock.user.findUnique.mockResolvedValue(null);
        const unknownUser = await request(app)
            .post("/api/auth/login")
            .send({ email: "missing@example.test", password: "password1" });

        prismaMock.user.findUnique.mockResolvedValue({
            id: "user-1",
            email: "user@example.test",
            passwordHash: await bcrypt.hash("correct-password", 4),
        });
        const wrongPassword = await request(app)
            .post("/api/auth/login")
            .send({ email: "user@example.test", password: "wrong-password" });

        expect(invalidBody.status).toBe(400);
        expect(unknownUser.status).toBe(400);
        expect(wrongPassword.status).toBe(400);
    });

    it("logs in with valid credentials and returns onboarding state", async () => {
        const user = {
            id: "user-1",
            email: "user@example.test",
            passwordHash: await bcrypt.hash("password1", 4),
            createdAt: new Date("2026-01-01T00:00:00.000Z"),
        };
        const profile = {
            heightCm: 170,
            currentWeight: 70,
            goalType: "maintain",
            targetWeight: 70,
            calorieTarget: 2000,
            proteinTarget: 100,
        };
        prismaMock.user.findUnique.mockResolvedValue(user);
        prismaMock.profile.findUnique.mockResolvedValue(profile);

        const response = await request(app)
            .post("/api/auth/login")
            .send({ email: user.email, password: "password1" });

        expect(response.status).toBe(200);
        expect(response.body.onboardingComplete).toBe(true);
        expect(response.body.profile).toMatchObject(profile);
        expect(typeof response.body.token).toBe("string");
    });

    it("protects /me against missing and invalid tokens", async () => {
        const missing = await request(app).get("/api/auth/me");
        const invalid = await request(app)
            .get("/api/auth/me")
            .set("Authorization", "Bearer invalid-token");

        expect(missing.status).toBe(401);
        expect(invalid.status).toBe(401);
        expect(prismaMock.user.findUnique).not.toHaveBeenCalled();
    });

    it("returns a configuration error when the JWT secret is missing", async () => {
        const configuredSecret = process.env.JWT_SECRET;
        const token = authHeaders().Authorization;
        delete process.env.JWT_SECRET;

        try {
            const response = await request(app)
                .get("/api/auth/me")
                .set("Authorization", token);

            expect(response.status).toBe(500);
            expect(response.body).toMatchObject({
                error: "Authentication is not configured.",
                code: "INTERNAL_SERVER_ERROR",
            });
        } finally {
            process.env.JWT_SECRET = configuredSecret;
        }
    });

    it("returns 404 when a valid token refers to a deleted user", async () => {
        prismaMock.user.findUnique.mockResolvedValue(null);

        const response = await request(app)
            .get("/api/auth/me")
            .set("Authorization", authHeaders().Authorization);

        expect(response.status).toBe(404);
        expect(response.body.error).toBe("User not found");
    });
});

describe("profile routes", () => {
    const profile = {
        id: "profile-1",
        userId: "user-1",
        age: 30,
        heightCm: 170,
        currentWeight: 70,
        activityLevel: "moderate",
        goalType: "maintain",
        targetWeight: 70,
        calorieTarget: 2000,
        proteinTarget: 100,
        weeklyBudget: null,
        allergies: [],
        dietaryPreferences: [],
    };

    it("loads a missing profile with null computed values", async () => {
        prismaMock.profile.findUnique.mockResolvedValue(null);

        const response = await request(app)
            .get("/api/profile")
            .set(authHeaders());

        expect(response.status).toBe(200);
        expect(response.body).toMatchObject({
            profile: null,
            onboardingComplete: false,
            bmi: null,
            bmiCategory: null,
        });
    });

    it("returns profile and computed BMI fields", async () => {
        prismaMock.profile.findUnique.mockResolvedValue(profile);

        const response = await request(app)
            .get("/api/profile")
            .set(authHeaders());

        expect(response.status).toBe(200);
        expect(response.body).toMatchObject({
            profile,
            onboardingComplete: true,
            bmi: 24.2,
            bmiCategory: "normal",
            bmiCategoryLabel: "Normal",
        });
    });

    it("upserts complete and partial profile data", async () => {
        prismaMock.profile.upsert.mockResolvedValue(profile);

        const response = await request(app)
            .put("/api/profile")
            .set(authHeaders())
            .send({ heightCm: 170, currentWeight: 70, goalType: "maintain" });

        expect(response.status).toBe(200);
        expect(prismaMock.profile.upsert).toHaveBeenCalledWith(
            expect.objectContaining({
                where: { userId: "user-1" },
                create: expect.objectContaining({
                    userId: "user-1",
                    heightCm: 170,
                }),
                update: {
                    heightCm: 170,
                    currentWeight: 70,
                    goalType: "maintain",
                },
            })
        );
    });

    it("accepts nullable profile fields and rejects invalid values", async () => {
        prismaMock.profile.upsert.mockResolvedValue({
            ...profile,
            weeklyBudget: null,
        });
        const nullable = await request(app)
            .put("/api/profile")
            .set(authHeaders())
            .send({ weeklyBudget: null });
        const invalid = await request(app)
            .put("/api/profile")
            .set(authHeaders())
            .send({ age: 12, goalType: "unknown" });

        expect(nullable.status).toBe(200);
        expect(invalid.status).toBe(400);
        expect(prismaMock.profile.upsert).toHaveBeenCalledTimes(1);
    });

    it("rejects unsupported dietary preferences and empty allergy names", async () => {
        const invalidPreferences = await request(app)
            .put("/api/profile")
            .set(authHeaders())
            .send({ dietaryPreferences: ["Vegetarian"] });
        const invalidAllergy = await request(app)
            .put("/api/profile")
            .set(authHeaders())
            .send({ allergies: ["   "] });

        expect(invalidPreferences.status).toBe(400);
        expect(invalidPreferences.body.details.fieldErrors.dietaryPreferences)
            .toEqual(
                expect.arrayContaining([
                    expect.stringContaining("vegetarian"),
                ])
            );
        expect(invalidAllergy.status).toBe(400);
        expect(prismaMock.profile.upsert).not.toHaveBeenCalled();
    });

    it("accepts onboarding dietary preferences in their canonical form", async () => {
        const dietaryPreferences = [
            "vegetarian",
            "vegan",
            "pescatarian",
            "gluten-free",
            "dairy-free",
            "halal",
        ];
        prismaMock.profile.upsert.mockResolvedValue({
            ...profile,
            dietaryPreferences,
        });

        const response = await request(app)
            .put("/api/profile")
            .set(authHeaders())
            .send({ dietaryPreferences });

        expect(response.status).toBe(200);
        expect(prismaMock.profile.upsert).toHaveBeenCalledWith(
            expect.objectContaining({
                create: expect.objectContaining({ dietaryPreferences }),
                update: { dietaryPreferences },
            })
        );
    });

    it("validates nutrition previews and computes estimates", async () => {
        const invalid = await request(app)
            .post("/api/profile/preview")
            .set(authHeaders())
            .send({ heightCm: 0 });
        const valid = await request(app)
            .post("/api/profile/preview")
            .set(authHeaders())
            .send({
                heightCm: 170,
                currentWeight: 70,
                age: 30,
                activityLevel: "moderate",
                goalType: "maintain",
            });

        expect(invalid.status).toBe(400);
        expect(valid.status).toBe(200);
        expect(valid.body).toMatchObject({
            bmi: 24.2,
            goalType: "maintain",
            bmiCategory: "normal",
        });
    });
});
