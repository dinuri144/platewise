import {
    bmiCategory,
    bmiCategoryLabel,
    buildNutritionPreview,
    calculateBmi,
    estimateCalorieTarget,
    estimateProteinTarget,
    suggestGoalType,
    suggestTargetWeight,
    type ActivityLevel,
    type GoalType,
} from "../../src/services/nutritionService.js";

describe("nutritionService", () => {
    describe("BMI", () => {
        it("calculates and rounds BMI to one decimal place", () => {
            expect(calculateBmi(70, 170)).toBe(24.2);
        });

        it.each([
            [0, 170],
            [70, 0],
            [-1, 170],
            [70, -1],
        ])("returns zero for invalid inputs %p and %p", (weight, height) => {
            expect(calculateBmi(weight, height)).toBe(0);
        });

        it.each([
            [18.4, "underweight"],
            [18.5, "normal"],
            [24.9, "normal"],
            [25, "overweight"],
            [29.9, "overweight"],
            [30, "obese"],
        ] as const)("classifies BMI %s as %s", (bmi, category) => {
            expect(bmiCategory(bmi)).toBe(category);
        });

        it.each([
            ["underweight", "Underweight"],
            ["normal", "Normal"],
            ["overweight", "Overweight"],
            ["obese", "Obese"],
        ] as const)("labels %s as %s", (category, label) => {
            expect(bmiCategoryLabel(category)).toBe(label);
        });
    });

    describe("goal and target suggestions", () => {
        it.each([
            [18.4, "gain"],
            [18.5, "maintain"],
            [24.9, "maintain"],
            [25, "lose"],
        ] as const)("suggests the expected goal for BMI %s", (bmi, goal) => {
            expect(suggestGoalType(bmi)).toBe(goal);
        });

        it("suggests a healthy-range target when gaining from below the range", () => {
            expect(suggestTargetWeight(50, 170, "gain")).toBe(54.5);
        });

        it("adds four kilograms for a gain goal in range", () => {
            expect(suggestTargetWeight(60, 170, "gain")).toBe(64);
        });

        it("caps a loss target at the healthy range maximum", () => {
            expect(suggestTargetWeight(100, 170, "lose")).toBe(72);
        });

        it("does not suggest a loss target below 30 kilograms", () => {
            expect(suggestTargetWeight(32, 170, "lose")).toBe(30);
        });

        it("keeps the current weight for a maintain goal", () => {
            expect(suggestTargetWeight(61.27, 170, "maintain")).toBe(61.3);
        });
    });

    describe("calorie and protein estimates", () => {
        it.each([
            ["sedentary", 1840],
            ["light", 2110],
            ["moderate", 2380],
            ["active", 2650],
        ] as const)("estimates maintenance calories for %s activity", (activity, calories) => {
            expect(
                estimateCalorieTarget(70, 170, 30, activity, "maintain")
            ).toBe(calories);
        });

        it.each([
            ["gain", 2240],
            ["lose", 1440],
            ["maintain", 1840],
        ] as const)("applies the %s goal adjustment", (goal, calories) => {
            expect(
                estimateCalorieTarget(70, 170, 30, "sedentary", goal)
            ).toBe(calories);
        });

        it("enforces the minimum calorie target", () => {
            expect(
                estimateCalorieTarget(40, 140, 120, "sedentary", "lose")
            ).toBe(1200);
        });

        it("rounds calorie estimates to the nearest ten", () => {
            expect(
                estimateCalorieTarget(70.1, 170, 30, "sedentary", "maintain") % 10
            ).toBe(0);
        });

        it.each([
            ["gain", 126],
            ["lose", 126],
            ["maintain", 98],
        ] as const)("estimates protein for the %s goal", (goal, protein) => {
            expect(estimateProteinTarget(70, goal)).toBe(protein);
        });

        it("rounds protein to a whole gram", () => {
            expect(estimateProteinTarget(61.2, "maintain")).toBe(86);
        });
    });

    it("allows explicit goal and target weight overrides in the preview", () => {
        const preview = buildNutritionPreview({
            heightCm: 170,
            currentWeight: 70,
            age: 30,
            activityLevel: "moderate",
            goalType: "gain",
            targetWeight: 80,
        });

        expect(preview.suggestedGoal).toBe("maintain");
        expect(preview.goalType).toBe("gain");
        expect(preview.targetWeight).toBe(80);
        expect(preview.suggestedProtein).toBe(126);
        expect(preview.disclaimer).toContain("not medical advice");
    });

    it("supports every typed activity and goal combination", () => {
        const activities: ActivityLevel[] = [
            "sedentary",
            "light",
            "moderate",
            "active",
        ];
        const goals: GoalType[] = ["gain", "lose", "maintain"];

        for (const activity of activities) {
            for (const goal of goals) {
                expect(
                    estimateCalorieTarget(70, 170, 30, activity, goal)
                ).toBeGreaterThanOrEqual(1200);
            }
        }
    });
});
