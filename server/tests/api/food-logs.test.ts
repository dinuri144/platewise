import request from "supertest";
import app from "../../src/app.js";
import { authHeaders } from "../helpers/auth";
import { prismaMock } from "../helpers/mockPrisma";

describe("/api/food-logs", () => {
    it("returns an empty today summary", async () => {
        prismaMock.foodLog.findMany.mockResolvedValue([]);

        const response = await request(app)
            .get("/api/food-logs/today")
            .set(authHeaders());

        expect(response.status).toBe(200);
        expect(response.body).toMatchObject({
            logs: [],
            totals: { calories: 0, protein: 0 },
        });
    });

    it("returns a seven-day summary with goal progress", async () => {
        prismaMock.foodLog.findMany.mockResolvedValue([]);
        prismaMock.profile.findUnique.mockResolvedValue({
            calorieTarget: 2000,
            proteinTarget: 100,
        });

        const response = await request(app)
            .get("/api/food-logs/weekly")
            .set(authHeaders());

        expect(response.status).toBe(200);
        expect(response.body.dailyData).toHaveLength(7);
        expect(response.body.summary).toMatchObject({
            totalCalories: 0,
            totalProtein: 0,
            averageCalories: 0,
            averageProtein: 0,
            loggedDays: 0,
        });
        expect(response.body.goals).toMatchObject({
            calorieTarget: 2000,
            proteinTarget: 100,
            calorieGoalDays: 0,
            proteinGoalDays: 0,
        });
    });

    it("queries from six days ago through the end of today", async () => {
        prismaMock.foodLog.findMany.mockResolvedValue([]);
        prismaMock.profile.findUnique.mockResolvedValue(null);
        const today = new Date();
        today.setHours(0, 0, 0, 0);
        const expectedStart = new Date(today);
        expectedStart.setDate(expectedStart.getDate() - 6);
        const expectedEnd = new Date(today);
        expectedEnd.setHours(23, 59, 59, 999);

        const response = await request(app)
            .get("/api/food-logs/weekly")
            .set(authHeaders());

        expect(response.status).toBe(200);
        const query = prismaMock.foodLog.findMany.mock.calls[0][0];
        expect(query.where.date.gte.getTime()).toBe(expectedStart.getTime());
        expect(query.where.date.lte.getTime()).toBe(expectedEnd.getTime());
    });

    it("filters food search to global and caller-owned food", async () => {
        prismaMock.food.findMany.mockResolvedValue([{ id: "food-1" }]);

        const response = await request(app)
            .get("/api/food-logs/foods")
            .query({ search: "egg" })
            .set(authHeaders());

        expect(response.status).toBe(200);
        expect(prismaMock.food.findMany).toHaveBeenCalledWith(
            expect.objectContaining({
                where: {
                    AND: [
                        {
                            name: {
                                contains: "egg",
                                mode: "insensitive",
                            },
                        },
                        { OR: [{ userId: null }, { userId: "user-1" }] },
                    ],
                },
            })
        );
    });

    it("creates a food log with scaled nutrition values", async () => {
        prismaMock.food.findMany.mockResolvedValue([
            {
                id: "food-1",
                userId: null,
                servingGrams: 100,
                calories: 130,
                protein: 2.7,
            },
        ]);
        prismaMock.foodLog.create.mockResolvedValue({
            id: "log-1",
            mealType: "LUNCH",
        });

        const response = await request(app)
            .post("/api/food-logs")
            .set(authHeaders())
            .send({
                mealType: "LUNCH",
                date: "2026-02-28",
                items: [{ foodId: "food-1", grams: 150 }],
            });

        expect(response.status).toBe(201);
        expect(prismaMock.foodLog.create).toHaveBeenCalledWith(
            expect.objectContaining({
                data: expect.objectContaining({
                    userId: "user-1",
                    date: new Date("2026-02-28"),
                    items: {
                        create: [
                            expect.objectContaining({
                                foodId: "food-1",
                                calories: 195,
                                protein: 4.05,
                            }),
                        ],
                    },
                }),
            })
        );
    });

    it("rejects malformed payloads and unknown foods", async () => {
        const invalid = await request(app)
            .post("/api/food-logs")
            .set(authHeaders())
            .send({ mealType: "INVALID", items: [] });

        prismaMock.food.findMany.mockResolvedValue([]);
        const missingFood = await request(app)
            .post("/api/food-logs")
            .set(authHeaders())
            .send({
                mealType: "LUNCH",
                items: [{ foodId: "unknown", grams: 10 }],
            });

        expect(invalid.status).toBe(400);
        expect(missingFood.status).toBe(400);
        expect(prismaMock.foodLog.create).not.toHaveBeenCalled();
    });

    it.each(["not-a-date", "2026-2-03", "2026-02-31"])(
        "rejects invalid date input %s before querying foods",
        async (date) => {
            const response = await request(app)
                .post("/api/food-logs")
                .set(authHeaders())
                .send({
                    mealType: "LUNCH",
                    date,
                    items: [{ foodId: "food-1", grams: 100 }],
                });

            expect(response.status).toBe(400);
            expect(response.body.error).toMatch(/Invalid date/);
            expect(prismaMock.food.findMany).not.toHaveBeenCalled();
            expect(prismaMock.foodLog.create).not.toHaveBeenCalled();
        }
    );

    it("defaults a missing date to now", async () => {
        prismaMock.food.findMany.mockResolvedValue([
            {
                id: "food-1",
                servingGrams: 100,
                calories: 100,
                protein: 10,
            },
        ]);
        prismaMock.foodLog.create.mockResolvedValue({ id: "log-1" });
        const before = Date.now();

        const response = await request(app)
            .post("/api/food-logs")
            .set(authHeaders())
            .send({
                mealType: "LUNCH",
                items: [{ foodId: "food-1", grams: 100 }],
            });

        const after = Date.now();
        expect(response.status).toBe(201);
        const date = prismaMock.foodLog.create.mock.calls[0][0].data.date;
        expect(date).toBeInstanceOf(Date);
        expect(date.getTime()).toBeGreaterThanOrEqual(before);
        expect(date.getTime()).toBeLessThanOrEqual(after);
    });

    it.each(["2024-02-29", "2026-12-31"])(
        "accepts valid date boundaries %s",
        async (date) => {
            prismaMock.food.findMany.mockResolvedValue([
                {
                    id: "food-1",
                    servingGrams: 100,
                    calories: 100,
                    protein: 10,
                },
            ]);
            prismaMock.foodLog.create.mockResolvedValue({ id: "log-1" });

            const response = await request(app)
                .post("/api/food-logs")
                .set(authHeaders())
                .send({
                    mealType: "LUNCH",
                    date,
                    items: [{ foodId: "food-1", grams: 100 }],
                });

            expect(response.status).toBe(201);
            expect(
                prismaMock.foodLog.create.mock.calls[0][0].data.date
            ).toEqual(new Date(`${date}T00:00:00.000Z`));
        }
    );

    it("deletes only a log owned by the authenticated user", async () => {
        prismaMock.foodLog.findFirst.mockResolvedValue(null);
        const notOwned = await request(app)
            .delete("/api/food-logs/log-1")
            .set(authHeaders());

        expect(notOwned.status).toBe(404);
        expect(prismaMock.foodLog.delete).not.toHaveBeenCalled();

        prismaMock.foodLog.findFirst.mockResolvedValue({ id: "log-1" });
        prismaMock.foodLog.delete.mockResolvedValue({ id: "log-1" });
        const deleted = await request(app)
            .delete("/api/food-logs/log-1")
            .set(authHeaders());

        expect(deleted.status).toBe(200);
        expect(prismaMock.foodLog.findFirst).toHaveBeenLastCalledWith({
            where: { id: "log-1", userId: "user-1" },
        });
    });
});
