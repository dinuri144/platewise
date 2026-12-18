import request from "supertest";
import app from "../../src/app.js";
import { authHeaders } from "../helpers/auth";
import { prismaMock } from "../helpers/mockPrisma";

const food = {
    id: "food-1",
    userId: null,
    name: "Rice",
    category: "Grains",
    servingUnit: "100g",
    servingGrams: 100,
    calories: 130,
    protein: 2.7,
    carbs: 28,
    fat: 0.3,
};

describe("/api/food", () => {
    it("requires authentication", async () => {
        const response = await request(app).get("/api/food");

        expect(response.status).toBe(401);
    });

    it("searches global and user-owned foods", async () => {
        prismaMock.food.findMany.mockResolvedValue([food]);

        const response = await request(app)
            .get("/api/food")
            .query({ search: "rice" })
            .set(authHeaders());

        expect(response.status).toBe(200);
        expect(response.body).toEqual([food]);
        expect(prismaMock.food.findMany).toHaveBeenCalledWith(
            expect.objectContaining({
                where: expect.objectContaining({
                    OR: [{ userId: null }, { userId: "user-1" }],
                    name: { contains: "rice", mode: "insensitive" },
                }),
                take: 30,
            })
        );
    });

    it("creates a custom food and rejects invalid nutrition fields", async () => {
        prismaMock.food.create.mockResolvedValue({ ...food, userId: "user-1" });

        const created = await request(app)
            .post("/api/food")
            .set(authHeaders())
            .send({
                name: "My rice",
                servingGrams: 100,
                calories: 130,
                protein: 2,
            });
        const invalid = await request(app)
            .post("/api/food")
            .set(authHeaders())
            .send({ name: "x", servingGrams: 0, calories: -1, protein: 2 });

        expect(created.status).toBe(201);
        expect(prismaMock.food.create).toHaveBeenCalledWith(
            expect.objectContaining({
                data: expect.objectContaining({
                    userId: "user-1",
                    isCustom: true,
                }),
            })
        );
        expect(invalid.status).toBe(400);
        expect(prismaMock.food.create).toHaveBeenCalledTimes(1);
    });

    it("validates quantities and prevents calculations on inaccessible foods", async () => {
        const invalid = await request(app)
            .post("/api/food/calculate")
            .set(authHeaders())
            .send({ foodId: "food-1", grams: 0 });

        prismaMock.food.findFirst.mockResolvedValue(null);
        const inaccessible = await request(app)
            .post("/api/food/calculate")
            .set(authHeaders())
            .send({ foodId: "other-users-food", grams: 100 });

        expect(invalid.status).toBe(400);
        expect(inaccessible.status).toBe(404);
        expect(prismaMock.food.findFirst).toHaveBeenCalledWith({
            where: {
                id: "other-users-food",
                OR: [{ userId: null }, { userId: "user-1" }],
            },
        });
    });

    it("calculates nutrition for an accessible food", async () => {
        prismaMock.food.findFirst.mockResolvedValue(food);

        const response = await request(app)
            .post("/api/food/calculate")
            .set(authHeaders())
            .send({ foodId: food.id, grams: 150 });

        expect(response.status).toBe(200);
        expect(response.body.nutrition).toEqual({
            grams: 150,
            calories: 195,
            protein: 4.1,
            carbs: 42,
            fat: 0.5,
        });
    });

    it("validates food-log dates and rejects inaccessible foods", async () => {
        const invalidDate = await request(app)
            .post("/api/food/log")
            .set(authHeaders())
            .send({
                date: "2026-02-31",
                mealType: "LUNCH",
                foodId: food.id,
                grams: 100,
            });

        prismaMock.food.findFirst.mockResolvedValue(null);
        const inaccessibleFood = await request(app)
            .post("/api/food/log")
            .set(authHeaders())
            .send({
                date: "2026-02-28",
                mealType: "LUNCH",
                foodId: "private-food",
                grams: 100,
            });

        expect(invalidDate.status).toBe(400);
        expect(inaccessibleFood.status).toBe(404);
        expect(prismaMock.foodLog.upsert).not.toHaveBeenCalled();
    });

    it("logs accessible food using a date-and-meal upsert", async () => {
        const result = {
            id: "log-1",
            items: [{ id: "item-1", foodId: food.id, calories: 130 }],
        };
        prismaMock.food.findFirst.mockResolvedValue(food);
        prismaMock.foodLog.upsert.mockResolvedValue(result);

        const response = await request(app)
            .post("/api/food/log")
            .set(authHeaders())
            .send({
                date: "2026-02-28",
                mealType: "DINNER",
                foodId: food.id,
                grams: 100,
            });

        expect(response.status).toBe(201);
        expect(response.body.id).toBe("log-1");
        expect(prismaMock.foodLog.upsert).toHaveBeenCalledWith(
            expect.objectContaining({
                where: {
                    userId_date_mealType: expect.objectContaining({
                        userId: "user-1",
                        mealType: "DINNER",
                    }),
                },
                create: expect.objectContaining({
                    userId: "user-1",
                    mealType: "DINNER",
                }),
            })
        );
    });

    it("returns today's log and totals calories, protein, carbs, and fat", async () => {
        prismaMock.foodLog.findMany.mockResolvedValue([
            {
                id: "log-1",
                items: [
                    {
                        grams: 150,
                        calories: 195,
                        protein: 4.1,
                        food: {
                            ...food,
                            servingGrams: 100,
                        },
                    },
                ],
            },
        ]);

        const response = await request(app)
            .get("/api/food/log/today")
            .set(authHeaders());

        expect(response.status).toBe(200);
        expect(response.body.totals).toEqual({
            calories: 195,
            protein: 4.1,
            carbs: 42,
            fat: 0.5,
        });
    });

    it("retrieves a selected date and rejects malformed dates", async () => {
        prismaMock.foodLog.findMany.mockResolvedValue([]);

        const valid = await request(app)
            .get("/api/food/log")
            .query({ date: "2026-02-28" })
            .set(authHeaders());
        const invalid = await request(app)
            .get("/api/food/log")
            .query({ date: "2026-02-31" })
            .set(authHeaders());

        expect(valid.status).toBe(200);
        expect(valid.body.date).toBe("2026-02-28");
        expect(invalid.status).toBe(400);
    });

    it("deletes only an item belonging to the authenticated user", async () => {
        prismaMock.foodLogItem.findFirst.mockResolvedValue(null);
        const notOwned = await request(app)
            .delete("/api/food/log/item/item-1")
            .set(authHeaders());

        expect(notOwned.status).toBe(404);
        expect(prismaMock.foodLogItem.delete).not.toHaveBeenCalled();

        prismaMock.foodLogItem.findFirst.mockResolvedValue({
            id: "item-1",
            foodLogId: "log-1",
        });
        prismaMock.foodLogItem.count.mockResolvedValue(0);
        const removed = await request(app)
            .delete("/api/food/log/item/item-1")
            .set(authHeaders());

        expect(removed.status).toBe(200);
        expect(prismaMock.foodLog.delete).toHaveBeenCalledWith({
            where: { id: "log-1" },
        });
    });
});
