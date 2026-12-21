import { Prisma, type PrismaClient } from "@prisma/client";
import { recipeSeedData, recipeSeedNames } from "./recipeSeedData.js";

type RecipeReadClient = Pick<Prisma.TransactionClient, "recipe">;
type RecipeSeedDatabase = Pick<PrismaClient, "$transaction">;

const ingredientSelection = {
    ingredientName: true,
    quantity: true,
    unit: true,
    isOptional: true,
} as const;

const recipeSelection = {
    ingredients: {
        select: ingredientSelection,
    },
} as const;

export type RecipeSeedReport = {
    publicRecordCount: number;
    activeRecordCount: number;
    missingNames: string[];
    duplicateNames: { name: string; ids: string[] }[];
    inactiveNames: string[];
    fieldMismatches: string[];
    ingredientMismatches: string[];
};

function sortedIngredientKeys(
    ingredients: {
        ingredientName: string;
        quantity: number;
        unit: string;
        isOptional: boolean;
    }[]
): string[] {
    return ingredients
        .map((ingredient) =>
            JSON.stringify([
                ingredient.ingredientName,
                ingredient.quantity,
                ingredient.unit,
                ingredient.isOptional,
            ])
        )
        .sort();
}

export async function inspectRecipeSeedState(
    client: RecipeReadClient
): Promise<RecipeSeedReport> {
    const records = await client.recipe.findMany({
        where: {
            name: { in: recipeSeedNames },
            userId: null,
        },
        include: recipeSelection,
    });

    const recordsByName = new Map<
        string,
        (typeof records)[number][]
    >();
    for (const record of records) {
        const matches = recordsByName.get(record.name) ?? [];
        matches.push(record);
        recordsByName.set(record.name, matches);
    }

    const missingNames = recipeSeedNames.filter(
        (name) => !recordsByName.has(name)
    );
    const duplicateNames = [...recordsByName.entries()]
        .filter(([, matches]) => matches.length > 1)
        .map(([name, matches]) => ({
            name,
            ids: matches.map((record) => record.id),
        }));
    const inactiveNames = [...recordsByName.entries()]
        .filter(([, matches]) => matches.some((record) => !record.isActive))
        .map(([name]) => name);
    const fieldMismatches = recipeSeedData
        .filter((expected) => {
            const matches = recordsByName.get(expected.name);
            return (
                matches?.some((record) =>
                    Object.entries(expected).some(([field, value]) => {
                        if (field === "ingredients") return false;
                        return (
                            JSON.stringify(
                                record[field as keyof typeof record]
                            ) !== JSON.stringify(value)
                        );
                    })
                ) ?? false
            );
        })
        .map((recipe) => recipe.name);
    const ingredientMismatches = recipeSeedData
        .filter((expected) => {
            const matches = recordsByName.get(expected.name);
            return (
                matches?.some(
                    (record) =>
                        JSON.stringify(
                            sortedIngredientKeys(record.ingredients)
                        ) !==
                        JSON.stringify(
                            sortedIngredientKeys(expected.ingredients)
                        )
                ) ?? false
            );
        })
        .map((recipe) => recipe.name);

    return {
        publicRecordCount: records.length,
        activeRecordCount: records.filter((record) => record.isActive).length,
        missingNames,
        duplicateNames,
        inactiveNames,
        fieldMismatches,
        ingredientMismatches,
    };
}

export class DuplicatePublicRecipeError extends Error {
    constructor(
        readonly duplicates: { name: string; ids: string[] }[]
    ) {
        super(
            `Duplicate public recipe records found: ${duplicates
                .map(({ name, ids }) => `${name} (${ids.join(", ")})`)
                .join("; ")}`
        );
        this.name = "DuplicatePublicRecipeError";
    }
}

export class UnsafeExistingRecipeIngredientsError extends Error {
    constructor(
        readonly recipeName: string,
        readonly duplicateIngredientNames: string[],
        readonly unexpectedIngredientNames: string[]
    ) {
        super(
            `Unsafe existing ingredient state for "${recipeName}": ${
                duplicateIngredientNames.length > 0
                    ? `duplicate names: ${duplicateIngredientNames.join(", ")}`
                    : ""
            }${
                duplicateIngredientNames.length > 0 &&
                unexpectedIngredientNames.length > 0
                    ? "; "
                    : ""
            }${
                unexpectedIngredientNames.length > 0
                    ? `unexpected names: ${unexpectedIngredientNames.join(", ")}`
                    : ""
            }`
        );
        this.name = "UnsafeExistingRecipeIngredientsError";
    }
}

export async function seedRecipeDataset(
    database: RecipeSeedDatabase
): Promise<{ created: number; updated: number }> {
    return database.$transaction(async (transaction) => {
        await transaction.$queryRaw(
            Prisma.sql`SELECT pg_advisory_xact_lock(1347174740, 1381380948)`
        );

        const existingRecords = await transaction.recipe.findMany({
            where: {
                name: { in: recipeSeedNames },
                userId: null,
            },
            select: {
                id: true,
                name: true,
                ingredients: {
                    select: {
                        ingredientName: true,
                    },
                },
            },
        });

        const recordsByName = new Map<
            string,
            (typeof existingRecords)[number][]
        >();
        for (const record of existingRecords) {
            const matches = recordsByName.get(record.name) ?? [];
            matches.push(record);
            recordsByName.set(record.name, matches);
        }

        const duplicates = [...recordsByName.entries()]
            .filter(([, matches]) => matches.length > 1)
            .map(([name, matches]) => ({
                name,
                ids: matches.map((record) => record.id),
            }));

        if (duplicates.length > 0) {
            throw new DuplicatePublicRecipeError(duplicates);
        }

        let created = 0;
        let updated = 0;

        for (const recipe of recipeSeedData) {
            const { ingredients, ...recipeFields } = recipe;
            const existing = recordsByName.get(recipe.name)?.[0];

            if (existing) {
                const expectedIngredientNames = new Set(
                    ingredients.map((ingredient) => ingredient.ingredientName)
                );
                const existingIngredientNames = existing.ingredients.map(
                    (ingredient) => ingredient.ingredientName
                );
                const duplicateIngredientNames = [
                    ...new Set(
                        existingIngredientNames.filter(
                            (name, index) =>
                                existingIngredientNames.indexOf(name) !== index
                        )
                    ),
                ];
                const unexpectedIngredientNames = [
                    ...new Set(
                        existingIngredientNames.filter(
                            (name) => !expectedIngredientNames.has(name)
                        )
                    ),
                ];

                if (
                    duplicateIngredientNames.length > 0 ||
                    unexpectedIngredientNames.length > 0
                ) {
                    throw new UnsafeExistingRecipeIngredientsError(
                        recipe.name,
                        duplicateIngredientNames,
                        unexpectedIngredientNames
                    );
                }

                const existingIngredientNameSet = new Set(
                    existingIngredientNames
                );
                const ingredientWrite = {
                    updateMany: ingredients
                        .filter((ingredient) =>
                            existingIngredientNameSet.has(
                                ingredient.ingredientName
                            )
                        )
                        .map((ingredient) => ({
                            where: {
                                ingredientName: ingredient.ingredientName,
                            },
                            data: ingredient,
                        })),
                    create: ingredients.filter(
                        (ingredient) =>
                            !existingIngredientNameSet.has(
                                ingredient.ingredientName
                            )
                    ),
                };

                await transaction.recipe.update({
                    where: { id: existing.id },
                    data: {
                        ...recipeFields,
                        isActive: true,
                        ingredients: ingredientWrite,
                    },
                });
                updated += 1;
            } else {
                await transaction.recipe.create({
                    data: {
                        ...recipeFields,
                        isActive: true,
                        ingredients: {
                            create: ingredients,
                        },
                    },
                });
                created += 1;
            }
        }

        return { created, updated };
    });
}
