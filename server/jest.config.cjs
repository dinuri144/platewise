const common = {
    rootDir: ".",
    testEnvironment: "node",
    transform: {
        "^.+\\.tsx?$": [
            "@swc/jest",
            {
                jsc: {
                    target: "es2022",
                    parser: {
                        syntax: "typescript",
                    },
                },
                module: {
                    type: "commonjs",
                },
            },
        ],
    },
    moduleFileExtensions: ["ts", "tsx", "js", "json"],
    moduleNameMapper: {
        "^(\\.{1,2}/.*)\\.js$": "$1",
    },
    collectCoverageFrom: [
        "src/**/*.ts",
        "!src/index.ts",
        "!src/scripts/**",
    ],
    coveragePathIgnorePatterns: ["<rootDir>/tests/"],
    clearMocks: true,
    restoreMocks: true,
};

module.exports = {
    coverageReporters: ["text", "lcov"],
    projects: [
        {
            ...common,
            displayName: "unit",
            testMatch: ["<rootDir>/tests/unit/**/*.test.ts"],
            setupFilesAfterEnv: ["<rootDir>/tests/setup.ts"],
        },
        {
            ...common,
            displayName: "api",
            testMatch: ["<rootDir>/tests/api/**/*.test.ts"],
            setupFilesAfterEnv: ["<rootDir>/tests/setup.ts"],
        },
        {
            ...common,
            displayName: "integration",
            testMatch: ["<rootDir>/tests/integration/**/*.test.ts"],
            setupFiles: ["<rootDir>/tests/integration/env.ts"],
            setupFilesAfterEnv: ["<rootDir>/tests/integration/setup.ts"],
            testTimeout: 20000,
        },
    ],
};
