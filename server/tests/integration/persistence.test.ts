import request from "supertest";
import app from "../../src/app.js";
import { prisma } from "../../src/lib/prisma.js";
import { authHeaders } from "../helpers/auth";

describe("PostgreSQL persistence", () => {
    it("persists profiles, foods, logs, and nested food-log items", async () => {
        const user = await prisma.user.create({
            data: {
                email: "persist@example.test",
                passwordHash: "test-password-hash",
            },
        });
        const profile = await prisma.profile.create({
            data: {
                userId: user.id,
                heightCm: 170,
                currentWeight: 70,
            },
        });
        const food = await prisma.food.create({
            data: {
                name: "Integration Rice",
                servingGrams: 100,
                calories: 130,
                protein: 2.7,
            },
        });
        const log = await prisma.foodLog.create({
            data: {
                userId: user.id,
                date: new Date("2026-03-01T00:00:00.000Z"),
                mealType: "LUNCH",
                items: {
                    create: {
                        foodId: food.id,
                        quantity: 150,
                        unit: "g",
                        grams: 150,
                        calories: 195,
                        protein: 4.05,
                    },
                },
            },
            include: { items: { include: { food: true } } },
        });

        expect(profile.userId).toBe(user.id);
        expect(log.items).toHaveLength(1);
        expect(log.items[0].food.name).toBe("Integration Rice");

        const persistedLog = await prisma.foodLog.findUnique({
            where: { id: log.id },
            include: { items: true },
        });
        expect(persistedLog?.items[0]).toMatchObject({
            grams: 150,
            calories: 195,
            protein: 4.05,
        });
    });

    it("enforces unique user email constraints", async () => {
        await prisma.user.create({
            data: {
                email: "duplicate@example.test",
                passwordHash: "test-password-hash",
            },
        });

        await expect(
            prisma.user.create({
                data: {
                    email: "duplicate@example.test",
                    passwordHash: "another-test-hash",
                },
            })
        ).rejects.toMatchObject({ code: "P2002" });
    });

    it("cascades owned records when deleting a user", async () => {
        const user = await prisma.user.create({
            data: {
                email: "cascade@example.test",
                passwordHash: "test-password-hash",
            },
        });
        await prisma.profile.create({
            data: { userId: user.id },
        });
        const food = await prisma.food.create({
            data: {
                name: "Cascade Food",
                servingGrams: 100,
                calories: 100,
                protein: 5,
                userId: user.id,
            },
        });
        await prisma.pantryItem.create({
            data: {
                userId: user.id,
                foodId: food.id,
                name: food.name,
                quantity: 100,
            },
        });
        await prisma.shoppingItem.create({
            data: { userId: user.id, name: "Cascade Item" },
        });

        await prisma.user.delete({ where: { id: user.id } });

        expect(await prisma.profile.findUnique({ where: { userId: user.id } }))
            .toBeNull();
        expect(await prisma.pantryItem.count({ where: { userId: user.id } }))
            .toBe(0);
        expect(await prisma.shoppingItem.count({ where: { userId: user.id } }))
            .toBe(0);
        expect(await prisma.food.findUnique({ where: { id: food.id } }))
            .toBeNull();
    });

    it("serves persisted data through the real Express app", async () => {
        const user = await prisma.user.create({
            data: {
                email: "http-integration@example.test",
                passwordHash: "test-password-hash",
            },
        });
        const food = await prisma.food.create({
            data: {
                name: "HTTP Integration Food",
                servingGrams: 100,
                calories: 220,
                protein: 10,
            },
        });

        const response = await request(app)
            .get("/api/food")
            .set(authHeaders(user.id))
            .query({ search: "HTTP Integration" });

        expect(response.status).toBe(200);
        expect(response.body).toEqual([
            expect.objectContaining({
                id: food.id,
                name: "HTTP Integration Food",
            }),
        ]);
    });
});
