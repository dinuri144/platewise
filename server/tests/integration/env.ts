const testDatabaseUrl = process.env.TEST_DATABASE_URL;

if (!testDatabaseUrl) {
    throw new Error("TEST_DATABASE_URL is required for database integration tests.");
}

function parseDatabaseUrl(value: string, label: string): {
    parsed: URL;
    databaseName: string;
    identity: string;
} {
    let parsed: URL;
    let databaseName: string;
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
        databaseName = decodeURIComponent(parsed.pathname.replace(/^\/+/, ""));
    } catch {
        throw new Error(`${label} must be a valid PostgreSQL connection URL without target overrides.`);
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
const applicationDatabaseIdentity = Object.prototype.hasOwnProperty.call(
    process.env,
    "PLATEWISE_APPLICATION_DATABASE_IDENTITY"
)
    ? process.env.PLATEWISE_APPLICATION_DATABASE_IDENTITY
    : undefined;

if (applicationDatabaseIdentity) {
    if (applicationDatabaseIdentity === testDatabase.identity) {
        throw new Error("TEST_DATABASE_URL must be separate from DATABASE_URL.");
    }
} else if (!Object.prototype.hasOwnProperty.call(
    process.env,
    "PLATEWISE_APPLICATION_DATABASE_IDENTITY"
) && process.env.DATABASE_URL) {
    const applicationDatabase = parseDatabaseUrl(process.env.DATABASE_URL, "DATABASE_URL");
    if (applicationDatabase.identity === testDatabase.identity) {
        throw new Error("TEST_DATABASE_URL must be separate from DATABASE_URL.");
    }
}

if (!["localhost", "127.0.0.1", "[::1]"].includes(testDatabase.parsed.hostname.toLowerCase())) {
    throw new Error("TEST_DATABASE_URL must connect to a local PostgreSQL instance.");
}

if (!testDatabase.databaseName.toLowerCase().includes("test")) {
    throw new Error("The TEST_DATABASE_URL database name must include 'test'.");
}

process.env.NODE_ENV = "test";
process.env.DATABASE_URL = testDatabaseUrl;
process.env.JWT_SECRET = "platewise-test-jwt-secret";
