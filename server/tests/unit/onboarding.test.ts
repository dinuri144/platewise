import { isOnboardingComplete } from "../../src/lib/onboarding.js";

const completeProfile = {
    heightCm: 170,
    currentWeight: 70,
    goalType: "maintain",
    targetWeight: 70,
    calorieTarget: 2000,
    proteinTarget: 100,
};

describe("isOnboardingComplete", () => {
    it("returns false when the profile is missing", () => {
        expect(isOnboardingComplete(null)).toBe(false);
    });

    it.each([
        "heightCm",
        "currentWeight",
        "goalType",
        "targetWeight",
        "calorieTarget",
        "proteinTarget",
    ])("returns false when %s is missing", (field) => {
        expect(
            isOnboardingComplete({
                ...completeProfile,
                [field]: null,
            })
        ).toBe(false);
    });

    it.each(["gain", "lose", "maintain"])(
        "accepts the %s goal",
        (goalType) => {
            expect(
                isOnboardingComplete({
                    ...completeProfile,
                    goalType,
                })
            ).toBe(true);
        }
    );

    it("rejects an unknown goal", () => {
        expect(
            isOnboardingComplete({
                ...completeProfile,
                goalType: "bulk",
            })
        ).toBe(false);
    });
});
