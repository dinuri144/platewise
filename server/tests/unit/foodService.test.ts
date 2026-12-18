import { prismaMock } from "../helpers/mockPrisma";
import {
    calculateFoodNutrition,
    searchFoods,
} from "../../src/services/foodService.js";

const food = {
    servingGrams: 100,
    calories: 165,
    protein: 31,
    carbs: 0,
    fat: 3.6,
};

describe("foodService", () => {
    describe("calculateFoodNutrition", () => {
        it("scales all nutrition values by serving size", () => {
            expect(calculateFoodNutrition(food, 150)).toEqual({
                grams: 150,
                calories: 247.5,
                protein: 46.5,
                carbs: 0,
                fat: 5.4,
            });
        });

        it.each([0, -1])("rejects non-positive grams: %s", (grams) => {
            expect(() => calculateFoodNutrition(food, grams)).toThrow(
                "Quantity must be greater than 0"
            );
        });

        it("rejects a non-positive serving size", () => {
            expect(() =>
                calculateFoodNutrition({ ...food, servingGrams: 0 }, 50)
            ).toThrow("Invalid food serving size");
        });

        it("rounds calculated values to one decimal place", () => {
            expect(
                calculateFoodNutrition(
                    { ...food, calories: 1, protein: 1, fat: 1 },
                    33
                )
            ).toEqual({
                grams: 33,
                calories: 0.3,
                protein: 0.3,
                carbs: 0,
                fat: 0.3,
            });
        });

        it("preserves unavailable carbohydrates and fat as null", () => {
            expect(
                calculateFoodNutrition(
                    { ...food, carbs: null, fat: null },
                    50
                )
            ).toMatchObject({ carbs: null, fat: null });
        });
    });

    describe("searchFoods", () => {
        it("returns database results and restricts them to global and caller-owned foods", async () => {
            const results = [{ id: "food-1", name: "Rice" }];
            prismaMock.food.findMany.mockResolvedValue(results);

            await expect(searchFoods("user-1")).resolves.toBe(results);
            expect(prismaMock.food.findMany).toHaveBeenCalledWith({
                where: {
                    OR: [{ userId: null }, { userId: "user-1" }],
                },
                orderBy: { name: "asc" },
                take: 30,
            });
        });

        it("applies a case-insensitive search and caps results at thirty", async () => {
            prismaMock.food.findMany.mockResolvedValue([]);

            await searchFoods("user-1", "  rice ");

            expect(prismaMock.food.findMany).toHaveBeenCalledWith({
                where: {
                    OR: [{ userId: null }, { userId: "user-1" }],
                    name: {
                        contains: "  rice ",
                        mode: "insensitive",
                    },
                },
                orderBy: { name: "asc" },
                take: 30,
            });
        });

        it("does not swallow Prisma errors", async () => {
            prismaMock.food.findMany.mockRejectedValue(new Error("db unavailable"));

            await expect(searchFoods("user-1")).rejects.toThrow("db unavailable");
        });
    });
});
