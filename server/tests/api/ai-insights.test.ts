jest.mock("../../src/services/geminiService.js", () => ({
    generateNutritionInsights: jest.fn(),
}));

import request from "supertest";
import { generateNutritionInsights } from "../../src/services/geminiService.js";
import app from "../../src/app.js";
import { authHeaders } from "../helpers/auth";
import { prismaMock } from "../helpers/mockPrisma";

const generateMock = jest.mocked(generateNutritionInsights);

const profile = {
    age: 30,
    currentWeight: 70,
    goalType: "maintain",
    targetWeight: 70,
    calorieTarget: 2000,
    proteinTarget: 100,
    weeklyBudget: 5000,
    allergies: [],
    dietaryPreferences: [],
};

const insights = {
    weeklyOverview: "A steady week.",
    strengths: ["Logged meals"],
    areasToImprove: ["Add variety"],
    recommendations: ["Plan ahead"],
    sriLankanFoodSuggestions: ["Dhal"],
    nextWeekPlan: ["Track meals"],
    disclaimer: "General information only.",
};

describe("/api/ai-insights/weekly", () => {
    it("returns 404 without a profile and does not call Gemini", async () => {
        prismaMock.profile.findUnique.mockResolvedValue(null);

        const response = await request(app)
            .post("/api/ai-insights/weekly")
            .set(authHeaders());

        expect(response.status).toBe(404);
        expect(generateMock).not.toHaveBeenCalled();
    });

    it("sends a seven-day zero-log summary to the mocked Gemini service", async () => {
        prismaMock.profile.findUnique.mockResolvedValue(profile);
        prismaMock.foodLog.findMany.mockResolvedValue([]);
        generateMock.mockResolvedValue(insights);

        const response = await request(app)
            .post("/api/ai-insights/weekly")
            .set(authHeaders());

        expect(response.status).toBe(200);
        expect(response.body.insights).toEqual(insights);
        expect(generateMock).toHaveBeenCalledWith(
            expect.objectContaining({
                summary: {
                    averageCalories: 0,
                    averageProtein: 0,
                    loggedDays: 0,
                },
                dailyData: expect.arrayContaining([
                    expect.objectContaining({ calories: 0, protein: 0 }),
                ]),
            })
        );
        expect(generateMock.mock.calls[0][0].dailyData).toHaveLength(7);
    });

    it("aggregates sparse logs and passes the meal breakdown to Gemini", async () => {
        prismaMock.profile.findUnique.mockResolvedValue(profile);
        const today = new Date();
        today.setHours(0, 0, 0, 0);
        prismaMock.foodLog.findMany.mockResolvedValue([
            {
                date: today,
                mealType: "LUNCH",
                items: [
                    { calories: 650, protein: 35 },
                    { calories: 150, protein: 5 },
                ],
            },
        ]);
        generateMock.mockResolvedValue(insights);

        const response = await request(app)
            .post("/api/ai-insights/weekly")
            .set(authHeaders());

        expect(response.status).toBe(200);
        expect(generateMock).toHaveBeenCalledWith(
            expect.objectContaining({
                summary: {
                    averageCalories: 114.3,
                    averageProtein: 5.7,
                    loggedDays: 1,
                },
                mealBreakdown: {
                    BREAKFAST: 0,
                    LUNCH: 800,
                    DINNER: 0,
                    SNACK: 0,
                },
            })
        );
    });

    it("converts a Gemini service failure into the route's error response", async () => {
        prismaMock.profile.findUnique.mockResolvedValue(profile);
        prismaMock.foodLog.findMany.mockResolvedValue([]);
        generateMock.mockRejectedValue(new Error("provider unavailable"));

        const response = await request(app)
            .post("/api/ai-insights/weekly")
            .set(authHeaders());

        expect(response.status).toBe(500);
        expect(response.body.error).toContain("Unable to generate");
    });
});
