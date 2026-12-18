const { spawnSync } = require("node:child_process");
const { existsSync } = require("node:fs");
const path = require("node:path");
const dotenv = require("dotenv");

const serverDirectory = path.resolve(__dirname, "..");
dotenv.config({ path: path.join(serverDirectory, ".env"), override: false });

const testDatabaseUrl = process.env.TEST_DATABASE_URL;
const applicationDatabaseUrl = process.env.DATABASE_URL;

if (!testDatabaseUrl) {
    console.error("Set TEST_DATABASE_URL to run database integration tests.");
    process.exit(1);
}

function parseDatabaseUrl(value, label) {
    let parsed;

    try {
        parsed = new URL(value);
        if (!/^postgres(?:ql)?:$/i.test(parsed.protocol)) {
            throw new Error("not PostgreSQL");
        }
        const targetOverrides = new Set([
            "database",
            "dbname",
            "host",
            "hostaddr",
            "port",
            "service",
            "servicefile",
        ]);
        if ([...parsed.searchParams.keys()].some((key) => targetOverrides.has(key.toLowerCase()))) {
            throw new Error("connection target override");
        }
    } catch {
        console.error(`${label} must be a valid PostgreSQL connection URL without target overrides.`);
        process.exit(1);
    }

    let databaseName;
    try {
        databaseName = decodeURIComponent(parsed.pathname.replace(/^\/+/, ""));
    } catch {
        console.error(`${label} must be a valid PostgreSQL connection URL.`);
        process.exit(1);
    }

    const hostname = parsed.hostname.toLowerCase();
    const identityHost = ["localhost", "127.0.0.1", "[::1]"].includes(hostname)
        ? "loopback"
        : hostname;

    return {
        parsed,
        databaseName,
        identity: [
            parsed.protocol.toLowerCase(),
            identityHost,
            parsed.port || "5432",
            databaseName,
        ].join("|"),
    };
}

const testDatabase = parseDatabaseUrl(testDatabaseUrl, "TEST_DATABASE_URL");

if (!["localhost", "127.0.0.1", "[::1]"].includes(testDatabase.parsed.hostname.toLowerCase())) {
    console.error("TEST_DATABASE_URL must connect to a local PostgreSQL instance.");
    process.exit(1);
}

if (!testDatabase.databaseName.toLowerCase().includes("test")) {
    console.error("The TEST_DATABASE_URL database name must include 'test'.");
    process.exit(1);
}

if (applicationDatabaseUrl) {
    const applicationDatabase = parseDatabaseUrl(applicationDatabaseUrl, "DATABASE_URL");
    if (applicationDatabase.identity === testDatabase.identity) {
        console.error("TEST_DATABASE_URL must be separate from DATABASE_URL.");
        process.exit(1);
    }
}

const env = {
    ...process.env,
    NODE_ENV: "test",
    PLATEWISE_APPLICATION_DATABASE_IDENTITY: applicationDatabaseUrl
        ? parseDatabaseUrl(applicationDatabaseUrl, "DATABASE_URL").identity
        : "",
    DATABASE_URL: testDatabaseUrl,
};

const prismaCli = path.join(serverDirectory, "node_modules", "prisma", "build", "index.js");
const jestCli = path.join(serverDirectory, "node_modules", "jest", "bin", "jest.js");

if (!existsSync(prismaCli) || !existsSync(jestCli)) {
    console.error("Install the server development dependencies before running integration tests.");
    process.exit(1);
}

const migrationResult = spawnSync(
    process.execPath,
    [prismaCli, "migrate", "deploy"],
    { cwd: serverDirectory, env, stdio: "inherit" }
);

if (migrationResult.status !== 0) {
    process.exit(migrationResult.status ?? 1);
}

const testResult = spawnSync(
    process.execPath,
    [
        jestCli,
        "--config",
        "jest.config.cjs",
        "--selectProjects",
        "integration",
        "--runInBand",
    ],
    { cwd: serverDirectory, env, stdio: "inherit" }
);

process.exit(testResult.status ?? 1);
