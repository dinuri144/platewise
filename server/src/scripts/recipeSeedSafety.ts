export type RecipeSeedEnvironment = "local" | "production";

export type RecipeSeedTarget = {
    connectionString: string;
    databaseName: string;
    environment: RecipeSeedEnvironment;
    hostname: string;
};

type Environment = Record<string, string | undefined>;

const localHosts = new Set(["localhost", "127.0.0.1", "::1"]);

function normalizeHostname(hostname: string): string {
    return hostname.toLowerCase().replace(/^\[|\]$/g, "");
}

export function resolveRecipeSeedTarget(
    environment: Environment = process.env
): RecipeSeedTarget {
    const connectionString = environment.RECIPE_SEED_DATABASE_URL;
    const expectedHost = environment.RECIPE_SEED_EXPECTED_HOST;
    const expectedDatabase = environment.RECIPE_SEED_EXPECTED_DATABASE;
    const seedEnvironment = environment.RECIPE_SEED_ENVIRONMENT;

    if (
        !connectionString ||
        !expectedHost ||
        !expectedDatabase ||
        !seedEnvironment
    ) {
        throw new Error(
            "Set RECIPE_SEED_DATABASE_URL, RECIPE_SEED_EXPECTED_HOST, RECIPE_SEED_EXPECTED_DATABASE, and RECIPE_SEED_ENVIRONMENT explicitly."
        );
    }

    if (seedEnvironment !== "local" && seedEnvironment !== "production") {
        throw new Error(
            "RECIPE_SEED_ENVIRONMENT must be either local or production."
        );
    }

    let parsedUrl: URL;
    try {
        parsedUrl = new URL(connectionString);
    } catch {
        throw new Error("RECIPE_SEED_DATABASE_URL is not a valid PostgreSQL URL.");
    }

    if (
        parsedUrl.protocol !== "postgres:" &&
        parsedUrl.protocol !== "postgresql:"
    ) {
        throw new Error("Recipe seeding requires a PostgreSQL connection URL.");
    }

    const hostname = normalizeHostname(parsedUrl.hostname);
    const expectedHostname = normalizeHostname(expectedHost.trim());
    const databaseName = decodeURIComponent(
        parsedUrl.pathname.replace(/^\/+/, "")
    );

    if (!hostname || !expectedHostname || hostname !== expectedHostname) {
        throw new Error(
            "Database hostname does not match RECIPE_SEED_EXPECTED_HOST."
        );
    }

    if (!databaseName || databaseName !== expectedDatabase.trim()) {
        throw new Error(
            "Database name does not match RECIPE_SEED_EXPECTED_DATABASE."
        );
    }

    const isLocalHost = localHosts.has(hostname);
    if (seedEnvironment === "local" && !isLocalHost) {
        throw new Error(
            "Local recipe seeding is permitted only for a loopback database host."
        );
    }

    if (seedEnvironment === "production" && isLocalHost) {
        throw new Error(
            "Production recipe seeding cannot target a loopback database host."
        );
    }

    if (
        seedEnvironment === "production" &&
        !hostname.endsWith(".neon.tech")
    ) {
        throw new Error(
            "Production recipe seeding requires a Neon PostgreSQL hostname."
        );
    }

    if (
        seedEnvironment === "production" &&
        parsedUrl.searchParams.get("sslmode") !== "verify-full"
    ) {
        throw new Error(
            "Production recipe seeding requires sslmode=verify-full."
        );
    }

    return {
        connectionString,
        databaseName,
        environment: seedEnvironment,
        hostname,
    };
}

export function productionConfirmationPhrase(
    target: Pick<RecipeSeedTarget, "hostname" | "databaseName">
): string {
    return `SEED PUBLIC RECIPES TO ${target.hostname}/${target.databaseName}`;
}

export async function confirmProductionRecipeSeed(
    target: RecipeSeedTarget
): Promise<void> {
    if (target.environment !== "production") {
        return;
    }

    if (!process.stdin.isTTY || !process.stdout.isTTY) {
        throw new Error(
            "Production seeding requires an interactive terminal for confirmation."
        );
    }

    const { createInterface } = await import("node:readline/promises");
    const terminal = createInterface({
        input: process.stdin,
        output: process.stdout,
    });

    try {
        const phrase = productionConfirmationPhrase(target);
        const answer = await terminal.question(
            `Type "${phrase}" to confirm production writes: `
        );

        if (answer !== phrase) {
            throw new Error("Production recipe seeding was not confirmed.");
        }
    } finally {
        terminal.close();
    }
}
