import { resetPrismaMock } from "./helpers/mockPrisma";

jest.mock("../src/lib/prisma.js", () => ({
    prisma: require("./helpers/mockPrisma").prismaMockClient,
}));

process.env.JWT_SECRET = "platewise-test-jwt-secret";

beforeEach(() => {
    resetPrismaMock();
    jest.spyOn(console, "error").mockImplementation(() => undefined);
    jest.spyOn(console, "log").mockImplementation(() => undefined);
});
