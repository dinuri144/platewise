import { spawnSync } from "node:child_process";
import path from "node:path";

const serverDirectory = path.resolve(__dirname, "../..");
const runnerPath = path.join(
    serverDirectory,
    "scripts",
    "run-integration-tests.cjs"
);

function runRunner(
    overrides: Record<string, string | undefined>
): ReturnType<typeof spawnSync> {
    const env = { ...process.env };

    for (const [key, value] of Object.entries(overrides)) {
        if (value === undefined) {
            delete env[key];
        } else {
            env[key] = value;
        }
    }

    return spawnSync(process.execPath, [runnerPath], {
        cwd: serverDirectory,
        env,
        encoding: "utf8",
    });
}

describe("integration runner database safety", () => {
    it("refuses to run without an explicit test database URL", () => {
        const result = runRunner({
            TEST_DATABASE_URL: undefined,
            DATABASE_URL: "postgresql://localhost/app",
        });

        expect(result.status).toBe(1);
        expect(result.stderr).toContain("Set TEST_DATABASE_URL");
    });

    it("refuses remote hosts even when the database name includes test", () => {
        const result = runRunner({
            TEST_DATABASE_URL: "postgresql://example.invalid/app_test",
            DATABASE_URL: undefined,
        });

        expect(result.status).toBe(1);
        expect(result.stderr).toContain("local PostgreSQL instance");
    });

    it("refuses local databases without a test-specific database name", () => {
        const result = runRunner({
            TEST_DATABASE_URL: "postgresql://localhost/app",
            DATABASE_URL: undefined,
        });

        expect(result.status).toBe(1);
        expect(result.stderr).toContain("database name must include 'test'");
    });

    it("refuses to reuse the configured application database", () => {
        const databaseUrl = "postgresql://localhost/app_test";
        const result = runRunner({
            TEST_DATABASE_URL: databaseUrl,
            DATABASE_URL: databaseUrl,
        });

        expect(result.status).toBe(1);
        expect(result.stderr).toContain("must be separate");
    });

    it("refuses the same database when credentials or URL formatting differ", () => {
        const result = runRunner({
            TEST_DATABASE_URL: "postgresql://test-user:test-pass@localhost:5432/app_test",
            DATABASE_URL: "postgresql://app-user:app-pass@127.0.0.1/app_test",
        });

        expect(result.status).toBe(1);
        expect(result.stderr).toContain("must be separate");
    });

    it("rejects URLs whose query parameters can redirect the database connection", () => {
        const result = runRunner({
            TEST_DATABASE_URL: "postgresql://localhost/app_test?host=example.invalid",
            DATABASE_URL: undefined,
        });

        expect(result.status).toBe(1);
        expect(result.stderr).toContain("without target overrides");
    });

    it("fails closed when the configured application database URL is invalid", () => {
        const result = runRunner({
            TEST_DATABASE_URL: "postgresql://localhost/app_test",
            DATABASE_URL: "not-a-database-url",
        });

        expect(result.status).toBe(1);
        expect(result.stderr).toContain("DATABASE_URL must be a valid PostgreSQL connection URL");
    });
});
