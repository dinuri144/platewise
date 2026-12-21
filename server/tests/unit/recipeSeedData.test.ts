import type { Prisma } from "@prisma/client";
import {
    recipeSeedData,
    recipeSeedNames,
    type RecipeSeed,
} from "../../src/scripts/recipeSeedData.js";
import {
    DuplicatePublicRecipeError,
    inspectRecipeSeedState,
    seedRecipeDataset,
} from "../../src/scripts/recipeSeedService.js";

type RecipeRow = RecipeSeed & { id: string };
type FindManyArgs = {
    where: { name: { in: string[] }; userId: null };
};
type WriteArgs = {
    where?: { id: string };
    data: Record<string, unknown>;
};
type IngredientUpdateArgs = {
    where: { ingredientName: string };
    data: RecipeSeed["ingredients"][number];
};

function clone<T>(value: T): T {
    return JSON.parse(JSON.stringify(value)) as T;
}

function createFakeDatabase(
    initialRows: RecipeRow[] = [],
    failOnName?: string
) {
    let rows = clone(initialRows);
    let nextId = 1;
    const findManyCalls: FindManyArgs[] = [];
    const updateCalls: WriteArgs[] = [];

    const findPublicRows = (
        source: RecipeRow[],
        args: FindManyArgs
    ): RecipeRow[] => {
        findManyCalls.push(args);
        return clone(
            source.filter(
                (row) =>
                    row.userId === null &&
                    args.where.name.in.includes(row.name)
            )
        );
    };

    const transaction = jest.fn(
        async (
            callback: (client: Prisma.TransactionClient) => Promise<unknown>
        ) => {
            const workingRows = clone(rows);
            const recipe = {
                findMany: jest.fn(async (args: FindManyArgs) =>
                    findPublicRows(workingRows, args)
                ),
                create: jest.fn(async ({ data }: WriteArgs) => {
                    const nestedIngredients = data.ingredients as {
                        create: RecipeSeed["ingredients"];
                    };
                    const { ingredients: _ignored, ...fields } = data;
                    const row = {
                        ...fields,
                        id: `created-${nextId++}`,
                        ingredients: clone(nestedIngredients.create),
                    } as unknown as RecipeRow;
                    workingRows.push(row);
                    if (row.name === failOnName) {
                        throw new Error("controlled transaction failure");
                    }
                    return row;
                }),
                update: jest.fn(async ({ where, data }: WriteArgs) => {
                    updateCalls.push({ where, data: clone(data) });
                    const row = workingRows.find(
                        (candidate) => candidate.id === where?.id
                    );
                    if (!row) throw new Error("record not found");

                    const nestedIngredients = data.ingredients as {
                        updateMany: IngredientUpdateArgs[];
                        create: RecipeSeed["ingredients"];
                    };
                    const { ingredients: _ignored, ...fields } = data;
                    for (const ingredientUpdate of nestedIngredients.updateMany) {
                        const ingredient = row.ingredients.find(
                            (candidate) =>
                                candidate.ingredientName ===
                                ingredientUpdate.where.ingredientName
                        );
                        if (!ingredient) {
                            throw new Error("ingredient record not found");
                        }
                        Object.assign(ingredient, ingredientUpdate.data);
                    }
                    Object.assign(row, fields, {
                        ingredients: [
                            ...row.ingredients,
                            ...clone(nestedIngredients.create),
                        ],
                    });
                    if (row.name === failOnName) {
                        throw new Error("controlled transaction failure");
                    }
                    return row;
                }),
            };
            const tx = {
                $queryRaw: jest.fn().mockResolvedValue([]),
                recipe,
            } as unknown as Prisma.TransactionClient;

            const result = await callback(tx);
            rows = workingRows;
            return result;
        }
    );

    return {
        client: {
            $transaction: transaction,
        } as unknown as Parameters<typeof seedRecipeDataset>[0],
        readClient: {
            recipe: {
                findMany: jest.fn(async (args: FindManyArgs) =>
                    findPublicRows(rows, args)
                ),
            },
        } as unknown as Parameters<typeof inspectRecipeSeedState>[0],
        getRows: () => clone(rows),
        findManyCalls,
        updateCalls,
        transaction,
    };
}

describe("recipe seed dataset", () => {
    it("contains the 12 local public recipes with complete ingredient lists", () => {
        expect(recipeSeedNames).toEqual([
            "Banana Milk Smoothie",
            "Chicken Vegetable Rice",
            "Gotukola Mallum",
            "Hath Maluwa (Seven Vegetable Curry)",
            "Kiribath (Sri Lankan Milk Rice)",
            "Kola Kenda (Sri Lankan Herbal Porridge)",
            "Polos Curry (Young Jackfruit Curry)",
            "Sri Lankan Dhal Curry",
            "Sri Lankan Egg Fried Rice",
            "Sri Lankan Pittu",
            "Sri Lankan String Hoppers",
            "Vegetable Omelette",
        ]);
        expect(new Set(recipeSeedNames).size).toBe(12);
        expect(
            recipeSeedData.every(
                (recipe) =>
                    recipe.userId === null &&
                    recipe.isActive &&
                    recipe.ingredients.length > 0
            )
        ).toBe(true);
    });

    it("creates missing public recipes and their ingredients", async () => {
        const database = createFakeDatabase();

        await expect(seedRecipeDataset(database.client)).resolves.toEqual({
            created: 12,
            updated: 0,
        });

        const rows = database.getRows();
        expect(rows).toHaveLength(12);
        for (const recipe of recipeSeedData) {
            const row = rows.find((candidate) => candidate.name === recipe.name);
            expect(row).toMatchObject({
                userId: null,
                isActive: true,
                ingredients: recipe.ingredients,
            });
        }
    });

    it("updates and reactivates existing public recipes", async () => {
        const expected = recipeSeedData[0];
        const database = createFakeDatabase([
            {
                ...clone(expected),
                id: "inactive-public",
                isActive: false,
                ingredients: [],
            },
        ]);

        await expect(seedRecipeDataset(database.client)).resolves.toEqual({
            created: 11,
            updated: 1,
        });

        expect(database.getRows()).toContainEqual(
            expect.objectContaining({
                id: "inactive-public",
                isActive: true,
                ingredients: expected.ingredients,
            })
        );
        expect(database.updateCalls[0].data.ingredients).not.toHaveProperty(
            "deleteMany"
        );
    });

    it("aborts rather than deleting unexpected existing ingredients", async () => {
        const expected = recipeSeedData[0];
        const initial = [
            {
                ...clone(expected),
                id: "public-with-extra-ingredient",
                ingredients: [
                    ...clone(expected.ingredients),
                    {
                        ingredientName: "Unlisted Ingredient",
                        quantity: 1,
                        unit: "g",
                        isOptional: false,
                    },
                ],
            },
        ];
        const database = createFakeDatabase(initial);

        await expect(seedRecipeDataset(database.client)).rejects.toMatchObject({
            name: "UnsafeExistingRecipeIngredientsError",
            recipeName: expected.name,
            unexpectedIngredientNames: ["Unlisted Ingredient"],
        });
        expect(database.getRows()).toEqual(initial);
        expect(database.updateCalls).toHaveLength(0);
    });

    it("reports duplicates and performs no recipe writes", async () => {
        const expected = recipeSeedData[0];
        const database = createFakeDatabase([
            { ...clone(expected), id: "duplicate-1" },
            { ...clone(expected), id: "duplicate-2" },
        ]);

        await expect(seedRecipeDataset(database.client)).rejects.toMatchObject({
            name: "DuplicatePublicRecipeError",
            duplicates: [
                {
                    name: expected.name,
                    ids: ["duplicate-1", "duplicate-2"],
                },
            ],
        });
        expect(database.getRows()).toHaveLength(2);
    });

    it("does not update user-created recipes with matching names", async () => {
        const seedRecipe = recipeSeedData[0];
        const userRecipe = {
            ...clone(seedRecipe),
            id: "user-owned",
            userId: "user-1",
            description: "User's own version",
        };
        const database = createFakeDatabase([userRecipe]);

        await expect(seedRecipeDataset(database.client)).resolves.toEqual({
            created: 12,
            updated: 0,
        });

        expect(database.getRows()).toContainEqual(
            expect.objectContaining({
                id: "user-owned",
                userId: "user-1",
                description: "User's own version",
            })
        );
        expect(database.getRows()).toHaveLength(13);
    });

    it("rolls back all recipe and ingredient writes when a transaction fails", async () => {
        const initial = [
            {
                ...clone(recipeSeedData[0]),
                id: "existing-public",
                description: "Before update",
            },
        ];
        const database = createFakeDatabase(
            initial,
            recipeSeedData[1].name
        );

        await expect(seedRecipeDataset(database.client)).rejects.toThrow(
            "controlled transaction failure"
        );
        expect(database.getRows()).toEqual(initial);
    });

    it("is repeatable without creating duplicate public records", async () => {
        const database = createFakeDatabase();

        await seedRecipeDataset(database.client);
        await expect(seedRecipeDataset(database.client)).resolves.toEqual({
            created: 0,
            updated: 12,
        });

        const report = await inspectRecipeSeedState(
            database.readClient
        );
        expect(report).toMatchObject({
            publicRecordCount: 12,
            activeRecordCount: 12,
            missingNames: [],
            duplicateNames: [],
            inactiveNames: [],
            fieldMismatches: [],
            ingredientMismatches: [],
        });
    });

    it("queries only public recipe records for the dataset", async () => {
        const database = createFakeDatabase();

        await seedRecipeDataset(database.client);

        expect(database.findManyCalls[0]).toMatchObject({
            where: {
                name: { in: recipeSeedNames },
                userId: null,
            },
        });
    });
});
