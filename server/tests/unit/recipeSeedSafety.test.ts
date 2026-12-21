import {
    productionConfirmationPhrase,
    resolveRecipeSeedTarget,
} from "../../src/scripts/recipeSeedSafety.js";

const localTarget = {
    RECIPE_SEED_DATABASE_URL:
        "postgresql://localhost:5432/platewise?schema=public",
    RECIPE_SEED_EXPECTED_HOST: "localhost",
    RECIPE_SEED_EXPECTED_DATABASE: "platewise",
    RECIPE_SEED_ENVIRONMENT: "local",
};

describe("recipe seed target safety", () => {
    it("requires a dedicated explicit target instead of falling back to DATABASE_URL", () => {
        expect(() =>
            resolveRecipeSeedTarget({
                DATABASE_URL: localTarget.RECIPE_SEED_DATABASE_URL,
            })
        ).toThrow("Set RECIPE_SEED_DATABASE_URL");
    });

    it("accepts an explicitly verified local database target", () => {
        expect(resolveRecipeSeedTarget(localTarget)).toMatchObject({
            hostname: "localhost",
            databaseName: "platewise",
            environment: "local",
        });
    });

    it("rejects a host that differs from the explicitly expected host", () => {
        expect(() =>
            resolveRecipeSeedTarget({
                ...localTarget,
                RECIPE_SEED_EXPECTED_HOST: "127.0.0.1",
            })
        ).toThrow("Database hostname does not match");
    });

    it("rejects a database name that differs from the expected database", () => {
        expect(() =>
            resolveRecipeSeedTarget({
                ...localTarget,
                RECIPE_SEED_EXPECTED_DATABASE: "production",
            })
        ).toThrow("Database name does not match");
    });

    it("rejects local hosts when production is selected", () => {
        expect(() =>
            resolveRecipeSeedTarget({
                ...localTarget,
                RECIPE_SEED_ENVIRONMENT: "production",
            })
        ).toThrow("cannot target a loopback database host");
    });

    it("requires a Neon host for production seeding", () => {
        expect(() =>
            resolveRecipeSeedTarget({
                ...localTarget,
                RECIPE_SEED_DATABASE_URL:
                    "postgresql://db.example.com:5432/platewise",
                RECIPE_SEED_EXPECTED_HOST: "db.example.com",
                RECIPE_SEED_ENVIRONMENT: "production",
            })
        ).toThrow("requires a Neon PostgreSQL hostname");
    });

    it("accepts a Neon host only when the expected host and database match", () => {
        expect(
            resolveRecipeSeedTarget({
                ...localTarget,
                RECIPE_SEED_DATABASE_URL:
                    "postgresql://ep-project.us-east-2.aws.neon.tech/platewise?sslmode=verify-full",
                RECIPE_SEED_EXPECTED_HOST:
                    "ep-project.us-east-2.aws.neon.tech",
                RECIPE_SEED_ENVIRONMENT: "production",
            })
        ).toMatchObject({
            hostname: "ep-project.us-east-2.aws.neon.tech",
            databaseName: "platewise",
            environment: "production",
        });
    });

    it("rejects production targets without full TLS certificate verification", () => {
        expect(() =>
            resolveRecipeSeedTarget({
                ...localTarget,
                RECIPE_SEED_DATABASE_URL:
                    "postgresql://ep-project.us-east-2.aws.neon.tech/platewise?sslmode=require",
                RECIPE_SEED_EXPECTED_HOST:
                    "ep-project.us-east-2.aws.neon.tech",
                RECIPE_SEED_ENVIRONMENT: "production",
            })
        ).toThrow("requires sslmode=verify-full");
    });

    it("requires the exact host and database in production confirmation", () => {
        expect(
            productionConfirmationPhrase({
                hostname: "ep-example.neon.tech",
                databaseName: "platewise",
            })
        ).toBe("SEED PUBLIC RECIPES TO ep-example.neon.tech/platewise");
    });
});
