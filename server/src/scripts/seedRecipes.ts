import dotenv from "dotenv";
import { PrismaClient } from "@prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";
import { logger } from "../lib/logger.js";
import {
    DuplicatePublicRecipeError,
    inspectRecipeSeedState,
    seedRecipeDataset,
    UnsafeExistingRecipeIngredientsError,
} from "./recipeSeedService.js";
import {
    confirmProductionRecipeSeed,
    resolveRecipeSeedTarget,
} from "./recipeSeedSafety.js";

dotenv.config({ path: ".env.recipe-seed" });

async function main(): Promise<void> {
    const checkOnly = process.argv.includes("--check");
    const target = resolveRecipeSeedTarget();

    console.log(
        `Recipe seed target verified: environment=${target.environment}, host=${target.hostname}, database=${target.databaseName}`
    );

    if (!checkOnly) {
        await confirmProductionRecipeSeed(target);
    }

    const prisma = new PrismaClient({
        adapter: new PrismaPg({
            connectionString: target.connectionString,
        }),
    });

    try {
        await prisma.$connect();
        const [databaseIdentity] = await prisma.$queryRaw<
            { database_name: string }[]
        >`SELECT current_database() AS database_name`;
        if (databaseIdentity?.database_name !== target.databaseName) {
            throw new Error(
                "Connected database name does not match the verified target."
            );
        }

        if (checkOnly) {
            const report = await inspectRecipeSeedState(prisma);
            console.log(JSON.stringify(report, null, 2));
            return;
        }

        const result = await seedRecipeDataset(prisma);
        logger.info(
            {
                event: "seed.recipes.completed",
                environment: target.environment,
                host: target.hostname,
                ...result,
            },
            "Recipe seeding completed"
        );
    } finally {
        await prisma.$disconnect();
    }
}

main().catch((error: unknown) => {
    if (error instanceof Error) {
        logger.error(
            {
                event: "seed.recipes.failed",
                errorType: error.name,
                ...(error instanceof DuplicatePublicRecipeError
                    ? { duplicates: error.duplicates }
                    : {}),
                ...(error instanceof UnsafeExistingRecipeIngredientsError
                    ? {
                          recipeName: error.recipeName,
                          duplicateIngredientNames:
                              error.duplicateIngredientNames,
                          unexpectedIngredientNames:
                              error.unexpectedIngredientNames,
                      }
                    : {}),
            },
            "Recipe seeding failed"
        );
    } else {
        logger.error(
            { event: "seed.recipes.failed", errorType: typeof error },
            "Recipe seeding failed"
        );
    }
    process.exitCode = 1;
});
