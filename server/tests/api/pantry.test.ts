import request from "supertest";
import app from "../../src/app.js";
import { authHeaders } from "../helpers/auth";
import { prismaMock } from "../helpers/mockPrisma";

function sriLankaTodayUtc(): number {
    const parts = new Intl.DateTimeFormat("en-CA", {
        timeZone: "Asia/Colombo",
        year: "numeric",
        month: "2-digit",
        day: "2-digit",
    }).formatToParts(new Date());
    const year = Number(parts.find((part) => part.type === "year")?.value);
    const month = Number(parts.find((part) => part.type === "month")?.value);
    const day = Number(parts.find((part) => part.type === "day")?.value);
    return Date.UTC(year, month - 1, day);
}

function utcDateOffset(days: number): Date {
    return new Date(sriLankaTodayUtc() + days * 24 * 60 * 60 * 1000);
}

describe("/api/pantry", () => {
    it("lists the authenticated user's items", async () => {
        prismaMock.pantryItem.findMany.mockResolvedValue([{ id: "pantry-1" }]);

        const response = await request(app)
            .get("/api/pantry")
            .set(authHeaders());

        expect(response.status).toBe(200);
        expect(response.body).toEqual([{ id: "pantry-1" }]);
        expect(prismaMock.pantryItem.findMany).toHaveBeenCalledWith(
            expect.objectContaining({ where: { userId: "user-1" } })
        );
    });

    it("counts expired items and includes the seven-day expiry boundary", async () => {
        prismaMock.pantryItem.count.mockResolvedValue(4);
        prismaMock.pantryItem.findMany.mockResolvedValue([
            { expiryDate: utcDateOffset(-1) },
            { expiryDate: utcDateOffset(0) },
            { expiryDate: utcDateOffset(7) },
            { expiryDate: utcDateOffset(8) },
        ]);

        const response = await request(app)
            .get("/api/pantry/summary")
            .set(authHeaders());

        expect(response.status).toBe(200);
        expect(response.body).toEqual({
            totalItems: 4,
            expiredItems: 1,
            expiringSoon: 2,
        });
    });

    it("creates an item with a valid date and global food", async () => {
        prismaMock.food.findFirst.mockResolvedValue({ id: "food-1", userId: null });
        prismaMock.pantryItem.create.mockResolvedValue({
            id: "pantry-1",
            name: "Rice",
            expiryDate: new Date("2026-03-01T00:00:00.000Z"),
        });

        const response = await request(app)
            .post("/api/pantry")
            .set(authHeaders())
            .send({
                name: "Rice",
                quantity: 2,
                expiryDate: "2026-03-01",
                foodId: "food-1",
            });

        expect(response.status).toBe(201);
        expect(prismaMock.pantryItem.create).toHaveBeenCalledWith(
            expect.objectContaining({
                data: expect.objectContaining({
                    userId: "user-1",
                    expiryDate: new Date("2026-03-01T00:00:00.000Z"),
                    foodId: "food-1",
                }),
            })
        );
    });

    it("rejects impossible dates and foods not accessible to the user", async () => {
        const invalidDate = await request(app)
            .post("/api/pantry")
            .set(authHeaders())
            .send({ name: "Rice", quantity: 2, expiryDate: "2026-02-31" });

        prismaMock.food.findFirst.mockResolvedValue(null);
        const inaccessibleFood = await request(app)
            .post("/api/pantry")
            .set(authHeaders())
            .send({
                name: "Rice",
                quantity: 2,
                foodId: "private-food",
            });

        expect(invalidDate.status).toBe(400);
        expect(inaccessibleFood.status).toBe(404);
        expect(prismaMock.pantryItem.create).not.toHaveBeenCalled();
    });

    it("updates and deletes only owned pantry items", async () => {
        prismaMock.pantryItem.findFirst.mockResolvedValue(null);
        const notOwnedUpdate = await request(app)
            .put("/api/pantry/pantry-1")
            .set(authHeaders())
            .send({ quantity: 3 });
        expect(notOwnedUpdate.status).toBe(404);

        prismaMock.pantryItem.findFirst.mockResolvedValue({ id: "pantry-1" });
        prismaMock.pantryItem.update.mockResolvedValue({ id: "pantry-1", quantity: 3 });
        const updated = await request(app)
            .put("/api/pantry/pantry-1")
            .set(authHeaders())
            .send({ quantity: 3, expiryDate: null });
        expect(updated.status).toBe(200);
        expect(prismaMock.pantryItem.update).toHaveBeenCalledWith(
            expect.objectContaining({
                where: { id: "pantry-1" },
                data: { quantity: 3, expiryDate: null },
            })
        );

        prismaMock.pantryItem.findFirst.mockResolvedValue(null);
        const notOwnedDelete = await request(app)
            .delete("/api/pantry/pantry-1")
            .set(authHeaders());
        expect(notOwnedDelete.status).toBe(404);

        prismaMock.pantryItem.findFirst.mockResolvedValue({ id: "pantry-1" });
        prismaMock.pantryItem.delete.mockResolvedValue({ id: "pantry-1" });
        const deleted = await request(app)
            .delete("/api/pantry/pantry-1")
            .set(authHeaders());
        expect(deleted.status).toBe(200);
    });

    it("rejects invalid update dates", async () => {
        const response = await request(app)
            .put("/api/pantry/pantry-1")
            .set(authHeaders())
            .send({ expiryDate: "2026-02-30" });

        expect(response.status).toBe(400);
        expect(prismaMock.pantryItem.update).not.toHaveBeenCalled();
    });
});
