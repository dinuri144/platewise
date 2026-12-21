import request from "supertest";
import app from "../../src/app.js";
import { authHeaders } from "../helpers/auth";
import { prismaMock } from "../helpers/mockPrisma";

const profile = {
    goalType: "maintain",
    calorieTarget: 900,
    proteinTarget: 60,
    allergies: ["peanut"],
    dietaryPreferences: ["vegan"],
};

const suitableRecipe = {
    id: "recipe-1",
    name: "Rice bowl",
    mealType: "LUNCH",
    isActive: true,
    caloriesPerServing: 300,
    proteinPerServing: 20,
    allergens: [],
    dietaryTags: ["vegan"],
    ingredients: [
        {
            ingredientName: "Rice",
            isOptional: false,
        },
    ],
};

describe("/api/recipes", () => {
    it("lists active recipes and applies validated filters", async () => {
        prismaMock.recipe.findMany.mockResolvedValue([suitableRecipe]);

        const response = await request(app)
            .get("/api/recipes")
            .query({ mealType: "lunch", search: "rice" })
            .set(authHeaders());

        expect(response.status).toBe(200);
        expect(response.body).toMatchObject({
            count: 1,
            recipes: [suitableRecipe],
        });
        expect(prismaMock.recipe.findMany).toHaveBeenCalledWith(
            expect.objectContaining({
                where: {
                    isActive: true,
                    OR: [
                        { userId: null },
                        { userId: "user-1" },
                    ],
                    mealType: "LUNCH",
                    name: { contains: "rice", mode: "insensitive" },
                },
            })
        );
    });

    it("rejects invalid meal-type filters", async () => {
        const response = await request(app)
            .get("/api/recipes")
            .query({ mealType: "brunch" })
            .set(authHeaders());

        expect(response.status).toBe(400);
        expect(prismaMock.recipe.findMany).not.toHaveBeenCalled();
    });

    it("returns 404 when recommendations require a missing profile", async () => {
        prismaMock.profile.findUnique.mockResolvedValue(null);

        const response = await request(app)
            .get("/api/recipes/recommendations")
            .set(authHeaders());

        expect(response.status).toBe(404);
        expect(prismaMock.pantryItem.findMany).not.toHaveBeenCalled();
    });

    it("excludes allergens and unsupported preferences, and scores pantry matches", async () => {
        prismaMock.profile.findUnique.mockResolvedValue(profile);
        prismaMock.pantryItem.findMany.mockResolvedValue([
            { name: "Rice", quantity: 1, expiryDate: null },
            { name: "Beans", quantity: 0, expiryDate: null },
        ]);
        prismaMock.recipe.findMany.mockResolvedValue([
            suitableRecipe,
            {
                ...suitableRecipe,
                id: "recipe-allergen",
                name: "Peanut rice",
                allergens: ["peanut"],
            },
            {
                ...suitableRecipe,
                id: "recipe-diet",
                name: "Vegetarian rice",
                dietaryTags: ["vegetarian"],
            },
        ]);

        const response = await request(app)
            .get("/api/recipes/recommendations")
            .set(authHeaders());

        expect(response.status).toBe(200);
        expect(response.body.count).toBe(1);
        expect(prismaMock.profile.findUnique).toHaveBeenCalledWith({
            where: { userId: "user-1" },
        });
        expect(prismaMock.recipe.findMany).toHaveBeenCalledWith(
            expect.objectContaining({
                where: {
                    isActive: true,
                    OR: [
                        { userId: null },
                        { userId: "user-1" },
                    ],
                },
            })
        );
        expect(response.body.recommendations[0]).toMatchObject({
            id: "recipe-1",
            matchedIngredients: ["Rice"],
            pantryMatchPercentage: 100,
            matchScore: 90,
        });
        expect(response.body.profileSummary).toMatchObject({
            allergies: ["peanut"],
            dietaryPreferences: ["vegan"],
        });
    });

    it("does not count optional ingredients in pantry match percentage", async () => {
        prismaMock.profile.findUnique.mockResolvedValue({
            ...profile,
            allergies: [],
            dietaryPreferences: [],
        });
        prismaMock.pantryItem.findMany.mockResolvedValue([
            { name: "Rice", quantity: 2 },
        ]);
        prismaMock.recipe.findMany.mockResolvedValue([
            {
                ...suitableRecipe,
                ingredients: [
                    { ingredientName: "Rice", isOptional: false },
                    { ingredientName: "Chili", isOptional: true },
                ],
            },
        ]);

        const response = await request(app)
            .get("/api/recipes/recommendations")
            .set(authHeaders());

        expect(response.status).toBe(200);
        expect(response.body.recommendations[0].pantryMatchPercentage).toBe(100);
    });

    it("uses calorie and goal fit when ranking recommendations", async () => {
        prismaMock.profile.findUnique.mockResolvedValue({
            ...profile,
            goalType: "lose",
            calorieTarget: 900,
            proteinTarget: 60,
            allergies: [],
            dietaryPreferences: [],
        });
        prismaMock.pantryItem.findMany.mockResolvedValue([]);
        prismaMock.recipe.findMany.mockResolvedValue([
            {
                ...suitableRecipe,
                id: "higher-calorie",
                name: "Higher calorie meal",
                caloriesPerServing: 700,
            },
            {
                ...suitableRecipe,
                id: "target-calorie",
                name: "Target calorie meal",
                caloriesPerServing: 300,
            },
        ]);

        const response = await request(app)
            .get("/api/recipes/recommendations")
            .set(authHeaders());

        expect(response.status).toBe(200);
        expect(response.body.recommendations[0].id).toBe("target-calorie");
        expect(response.body.recommendations[0].matchScore).toBeGreaterThan(
            response.body.recommendations[1].matchScore
        );
        expect(response.body.recommendations[0].matchReasons).toContain(
            "Considered your lose goal"
        );
    });
});
