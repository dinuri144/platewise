import { afterAll, afterEach, beforeAll } from "@jest/globals";
import { disconnectPrisma, prisma } from "../../src/lib/prisma.js";

async function clearTestData(): Promise<void> {
    await prisma.shoppingItem.deleteMany();
    await prisma.recipeIngredient.deleteMany();
    await prisma.recipe.deleteMany();
    await prisma.pantryItem.deleteMany();
    await prisma.foodLogItem.deleteMany();
    await prisma.foodLog.deleteMany();
    await prisma.food.deleteMany();
    await prisma.profile.deleteMany();
    await prisma.user.deleteMany();
}

beforeAll(async () => {
    await prisma.$connect();
    await clearTestData();
});

afterEach(async () => {
    await clearTestData();
});

afterAll(async () => {
    await disconnectPrisma();
});
