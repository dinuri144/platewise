import type { PrismaClient } from "@prisma/client";

const delegateMethods = [
    "aggregate",
    "count",
    "create",
    "createMany",
    "delete",
    "deleteMany",
    "findFirst",
    "findMany",
    "findUnique",
    "groupBy",
    "update",
    "updateMany",
    "upsert",
];

type MockDelegate = Record<string, jest.Mock>;

function createMockDelegate(): MockDelegate {
    return Object.fromEntries(
        delegateMethods.map((method) => [method, jest.fn()])
    ) as MockDelegate;
}

export const prismaMock = {
    user: createMockDelegate(),
    profile: createMockDelegate(),
    food: createMockDelegate(),
    foodLog: createMockDelegate(),
    foodLogItem: createMockDelegate(),
    pantryItem: createMockDelegate(),
    recipe: createMockDelegate(),
    recipeIngredient: createMockDelegate(),
    shoppingItem: createMockDelegate(),
    $connect: jest.fn(),
    $disconnect: jest.fn(),
};

export const prismaMockClient = prismaMock as unknown as PrismaClient;

export function resetPrismaMock(): void {
    for (const value of Object.values(prismaMock)) {
        if (typeof value === "object" && value !== null) {
            for (const method of Object.values(value)) {
                method.mockReset();
            }
        } else {
            value.mockReset();
        }
    }
}
