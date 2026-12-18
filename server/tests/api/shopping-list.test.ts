import request from "supertest";
import app from "../../src/app.js";
import { authHeaders } from "../helpers/auth";
import { prismaMock } from "../helpers/mockPrisma";

const recipe = {
    id: "recipe-1",
    name: "Rice bowl",
    isActive: true,
    userId: null,
    ingredients: [
        {
            ingredientName: "Rice",
            quantity: 500,
            unit: "g",
            isOptional: false,
        },
    ],
};

describe("/api/shopping-list", () => {
    it("lists only the authenticated user's items", async () => {
        prismaMock.shoppingItem.findMany.mockResolvedValue([{ id: "item-1" }]);

        const response = await request(app)
            .get("/api/shopping-list")
            .set(authHeaders());

        expect(response.status).toBe(200);
        expect(response.body).toEqual([{ id: "item-1" }]);
        expect(prismaMock.shoppingItem.findMany).toHaveBeenCalledWith(
            expect.objectContaining({ where: { userId: "user-1" } })
        );
    });

    it("subtracts matching pantry quantities after unit conversion", async () => {
        prismaMock.pantryItem.findMany.mockResolvedValue([
            { name: "Rice", quantity: 500, unit: "g" },
        ]);
        prismaMock.shoppingItem.create.mockResolvedValue({
            id: "shopping-1",
            name: "Rice",
            quantity: 0.5,
            unit: "kg",
        });

        const response = await request(app)
            .post("/api/shopping-list")
            .set(authHeaders())
            .send({ name: "Rice", quantity: 1, unit: "kg" });

        expect(response.status).toBe(201);
        expect(prismaMock.shoppingItem.create).toHaveBeenCalledWith(
            expect.objectContaining({
                data: expect.objectContaining({
                    userId: "user-1",
                    quantity: 0.5,
                    unit: "kg",
                    source: "MANUAL",
                }),
            })
        );
    });

    it("does not add an item already fully available in the pantry", async () => {
        prismaMock.pantryItem.findMany.mockResolvedValue([
            { name: "Rice", quantity: 1000, unit: "g" },
        ]);

        const response = await request(app)
            .post("/api/shopping-list")
            .set(authHeaders())
            .send({ name: "Rice", quantity: 1, unit: "kg" });

        expect(response.status).toBe(200);
        expect(response.body.alreadyAvailable).toBe(true);
        expect(prismaMock.shoppingItem.create).not.toHaveBeenCalled();
    });

    it("rejects invalid create and empty update payloads", async () => {
        const invalidCreate = await request(app)
            .post("/api/shopping-list")
            .set(authHeaders())
            .send({ name: "", quantity: -2 });
        const emptyUpdate = await request(app)
            .put("/api/shopping-list/item-1")
            .set(authHeaders())
            .send({});

        expect(invalidCreate.status).toBe(400);
        expect(emptyUpdate.status).toBe(400);
    });

    it("updates and deletes only items owned by the caller", async () => {
        prismaMock.shoppingItem.findFirst.mockResolvedValue(null);
        const missing = await request(app)
            .put("/api/shopping-list/item-1")
            .set(authHeaders())
            .send({ isPurchased: true });
        expect(missing.status).toBe(404);

        prismaMock.shoppingItem.findFirst.mockResolvedValue({ id: "item-1" });
        prismaMock.shoppingItem.update.mockResolvedValue({
            id: "item-1",
            isPurchased: true,
        });
        const updated = await request(app)
            .put("/api/shopping-list/item-1")
            .set(authHeaders())
            .send({ isPurchased: true });
        expect(updated.status).toBe(200);

        prismaMock.shoppingItem.findFirst.mockResolvedValue(null);
        const notOwnedDelete = await request(app)
            .delete("/api/shopping-list/item-1")
            .set(authHeaders());
        expect(notOwnedDelete.status).toBe(404);

        prismaMock.shoppingItem.findFirst.mockResolvedValue({ id: "item-1" });
        prismaMock.shoppingItem.delete.mockResolvedValue({ id: "item-1" });
        const deleted = await request(app)
            .delete("/api/shopping-list/item-1")
            .set(authHeaders());
        expect(deleted.status).toBe(200);
    });

    it("generates aggregated missing ingredients from selected recipes", async () => {
        prismaMock.recipe.findMany.mockResolvedValue([
            recipe,
            {
                ...recipe,
                id: "recipe-2",
                name: "Rice curry",
                ingredients: [
                    {
                        ingredientName: "Rice",
                        quantity: 300,
                        unit: "g",
                        isOptional: false,
                    },
                    {
                        ingredientName: "Salt",
                        quantity: 1,
                        unit: "g",
                        isOptional: true,
                    },
                ],
            },
        ]);
        prismaMock.pantryItem.findMany.mockResolvedValue([
            { name: "Rice", quantity: 250, unit: "g" },
        ]);
        prismaMock.shoppingItem.findMany.mockResolvedValue([]);
        prismaMock.shoppingItem.create.mockResolvedValue({
            id: "generated-1",
            name: "Rice",
            quantity: 550,
            unit: "g",
        });

        const response = await request(app)
            .post("/api/shopping-list/generate")
            .set(authHeaders())
            .send({ recipeIds: ["recipe-1", "recipe-2"] });

        expect(response.status).toBe(200);
        expect(response.body).toMatchObject({
            generatedCount: 1,
            skippedCount: 0,
            selectedRecipes: ["Rice bowl", "Rice curry"],
        });
        expect(prismaMock.shoppingItem.create).toHaveBeenCalledWith(
            expect.objectContaining({
                data: expect.objectContaining({
                    name: "Rice",
                    quantity: 550,
                    recipeNames: ["Rice bowl", "Rice curry"],
                }),
            })
        );
    });

    it("updates an existing generated item instead of duplicating it", async () => {
        prismaMock.recipe.findMany.mockResolvedValue([recipe]);
        prismaMock.pantryItem.findMany.mockResolvedValue([]);
        prismaMock.shoppingItem.findMany.mockResolvedValue([
            {
                id: "generated-1",
                name: "Rice",
                quantity: 100,
                unit: "g",
                recipeNames: ["Older recipe"],
            },
        ]);
        prismaMock.shoppingItem.update.mockResolvedValue({
            id: "generated-1",
            quantity: 500,
        });

        const response = await request(app)
            .post("/api/shopping-list/generate")
            .set(authHeaders())
            .send({ recipeIds: ["recipe-1"] });

        expect(response.status).toBe(200);
        expect(prismaMock.shoppingItem.update).toHaveBeenCalledWith(
            expect.objectContaining({
                where: { id: "generated-1" },
                data: expect.objectContaining({
                    quantity: 500,
                    recipeNames: ["Older recipe", "Rice bowl"],
                }),
            })
        );
        expect(prismaMock.shoppingItem.create).not.toHaveBeenCalled();
    });

    it("rejects invalid recipe selections and reports no matching recipes", async () => {
        const invalid = await request(app)
            .post("/api/shopping-list/generate")
            .set(authHeaders())
            .send({ recipeIds: [] });

        prismaMock.recipe.findMany.mockResolvedValue([]);
        const missing = await request(app)
            .post("/api/shopping-list/generate")
            .set(authHeaders())
            .send({ recipeIds: ["missing"] });

        expect(invalid.status).toBe(400);
        expect(missing.status).toBe(404);
    });
});
