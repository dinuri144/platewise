jest.mock("@google/genai", () => ({
    GoogleGenAI: jest.fn().mockImplementation(() => ({
        models: {
            generateContent: jest.fn(),
        },
    })),
}));

import { GoogleGenAI } from "@google/genai";
import {
    generateNutritionInsights,
    type NutritionAIInput,
} from "../../src/services/geminiService.js";

const validResult = {
    weeklyOverview: "A balanced week.",
    strengths: ["Logged breakfast"],
    areasToImprove: ["Add vegetables"],
    recommendations: ["Plan meals"],
    sriLankanFoodSuggestions: ["Dhal"],
    nextWeekPlan: ["Log three meals"],
    disclaimer: "General information only.",
};

const input: NutritionAIInput = {
    profile: {
        age: 30,
        currentWeight: 70,
        goalType: "maintain",
        targetWeight: 70,
        calorieTarget: 2000,
        proteinTarget: 100,
        weeklyBudget: 5000,
        allergies: [],
        dietaryPreferences: [],
    },
    summary: {
        averageCalories: 1800,
        averageProtein: 90,
        loggedDays: 4,
    },
    dailyData: [{ day: "Mon", calories: 1800, protein: 90 }],
    mealBreakdown: {
        BREAKFAST: 500,
        LUNCH: 700,
        DINNER: 500,
        SNACK: 100,
    },
};

const mockedGoogleGenAI = GoogleGenAI as unknown as jest.Mock;
let generateContent: jest.Mock;

describe("generateNutritionInsights", () => {
    beforeEach(() => {
        process.env.GEMINI_API_KEY = "test-gemini-key";
        generateContent = jest.fn();
        mockedGoogleGenAI.mockImplementation(() => ({
            models: { generateContent },
        }));
    });

    afterEach(() => {
        jest.useRealTimers();
        delete process.env.GEMINI_API_KEY;
    });

    it("rejects when the API key is missing without constructing the SDK", async () => {
        delete process.env.GEMINI_API_KEY;

        await expect(generateNutritionInsights(input)).rejects.toThrow(
            "GEMINI_API_KEY is not configured"
        );
        expect(mockedGoogleGenAI).not.toHaveBeenCalled();
    });

    it("parses a successful JSON response and sends the supplied data", async () => {
        generateContent.mockResolvedValue({
            text: JSON.stringify(validResult),
        });

        await expect(generateNutritionInsights(input)).resolves.toEqual(validResult);
        expect(generateContent).toHaveBeenCalledWith(
            expect.objectContaining({
                model: "gemini-3.8-flash",
                contents: expect.stringContaining('"averageCalories": 1800'),
                config: expect.objectContaining({
                    responseMimeType: "application/json",
                }),
            })
        );
    });

    it("rejects an empty response", async () => {
        generateContent.mockResolvedValue({ text: "" });

        await expect(generateNutritionInsights(input)).rejects.toThrow(
            "Gemini returned an empty response."
        );
    });

    it("rejects malformed JSON", async () => {
        generateContent.mockResolvedValue({ text: "{not json" });

        await expect(generateNutritionInsights(input)).rejects.toThrow(
            "Gemini returned an invalid JSON response."
        );
    });

    it.each([
        [{ ...validResult, weeklyOverview: 7 }],
        [{ ...validResult, strengths: "not-an-array" }],
        [{ ...validResult, recommendations: [null] }],
        [{ ...validResult, disclaimer: undefined }],
    ])("rejects an invalid response shape", async (result) => {
        generateContent.mockResolvedValue({ text: JSON.stringify(result) });

        await expect(generateNutritionInsights(input)).rejects.toThrow();
    });

    it("retries 503 failures and succeeds on a later attempt", async () => {
        jest.useFakeTimers();
        generateContent
            .mockRejectedValueOnce({ status: 503 })
            .mockResolvedValueOnce({ text: JSON.stringify(validResult) });

        const result = generateNutritionInsights(input);
        await jest.runAllTimersAsync();

        await expect(result).resolves.toEqual(validResult);
        expect(generateContent).toHaveBeenCalledTimes(2);
    });

    it("does not retry unrelated service failures", async () => {
        generateContent.mockRejectedValue({ status: 429, message: "rate limited" });

        await expect(generateNutritionInsights(input)).rejects.toMatchObject({
            status: 429,
        });
        expect(generateContent).toHaveBeenCalledTimes(1);
    });

    it("rejects a request that exceeds the timeout", async () => {
        jest.useFakeTimers();
        generateContent.mockReturnValue(new Promise(() => undefined));

        const result = generateNutritionInsights(input);
        const rejection = expect(result).rejects.toThrow(
            "Gemini took too long to respond. Please try again."
        );
        await jest.advanceTimersByTimeAsync(120_000);

        await rejection;
        expect(generateContent).toHaveBeenCalledTimes(1);
    });
});
