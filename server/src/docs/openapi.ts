const errorResponse = {
    description: "The request failed.",
    content: {
        "application/json": {
            schema: { $ref: "#/components/schemas/ApiError" },
        },
    },
};

const commonErrorResponses = {
    "400": errorResponse,
    "401": errorResponse,
    "403": errorResponse,
    "404": errorResponse,
    "409": errorResponse,
    "500": errorResponse,
    "503": errorResponse,
};

function jsonResponse(description: string, schemaName = "JsonObject") {
    return {
        description,
        content: {
            "application/json": {
                schema: { $ref: `#/components/schemas/${schemaName}` },
            },
        },
    };
}

function requestBody(schemaName: string) {
    return {
        required: true,
        content: {
            "application/json": {
                schema: { $ref: `#/components/schemas/${schemaName}` },
            },
        },
    };
}

function operation(
    summary: string,
    successCode: "200" | "201",
    successDescription: string,
    options: {
        body?: string;
        public?: boolean;
        query?: unknown[];
        params?: unknown[];
        successSchema?: string;
        errors?: Record<string, unknown>;
    } = {}
) {
    return {
        summary,
        tags: [] as string[],
        ...(options.public ? {} : { security: [{ bearerAuth: [] }] }),
        ...(
            options.params || options.query
                ? { parameters: [...(options.params ?? []), ...(options.query ?? [])] }
                : {}
        ),
        ...(options.body ? { requestBody: requestBody(options.body) } : {}),
        responses: {
            [successCode]: jsonResponse(
                successDescription,
                options.successSchema ?? "JsonObject"
            ),
            ...commonErrorResponses,
            ...options.errors,
        },
    };
}

function route(
    summary: string,
    successCode: "200" | "201",
    successDescription: string,
    options: {
        body?: string;
        public?: boolean;
        query?: unknown[];
        params?: unknown[];
        successSchema?: string;
        errors?: Record<string, unknown>;
    } = {},
    tag: string
) {
    const result = operation(summary, successCode, successDescription, options);
    result.tags = [tag];
    return result;
}

const idParameter = {
    name: "id",
    in: "path",
    required: true,
    description: "Resource identifier.",
    schema: { type: "string" },
};

const itemIdParameter = {
    ...idParameter,
    name: "itemId",
};

const searchParameter = {
    name: "search",
    in: "query",
    required: false,
    schema: { type: "string" },
};

const successOnlyErrors = {
    "500": errorResponse,
    "503": errorResponse,
};

export const openApiSpec = {
    openapi: "3.0.3",
    info: {
        title: "PlateWise API",
        version: "1.0.0",
        description:
            "HTTP API for PlateWise nutrition tracking, food logging, pantry management, recipes, and shopping lists.",
    },
    servers: [{ url: "/", description: "Current server" }],
    tags: [
        { name: "Health" },
        { name: "Authentication" },
        { name: "Profile" },
        { name: "Food" },
        { name: "Food logs" },
        { name: "Pantry" },
        { name: "Recipes" },
        { name: "Shopping list" },
        { name: "AI insights" },
    ],
    paths: {
        "/api/health": {
            get: route(
                "Check API and database health",
                "200",
                "Service is healthy.",
                {
                    public: true,
                    successSchema: "Health",
                    errors: {
                        "503": {
                            description: "Database unavailable.",
                            content: {
                                "application/json": {
                                    schema: { $ref: "#/components/schemas/HealthError" },
                                },
                            },
                        },
                    },
                },
                "Health"
            ),
        },
        "/api/auth/register": {
            post: route(
                "Register a user",
                "201",
                "User registered.",
                {
                    public: true,
                    body: "Credentials",
                    successSchema: "AuthResult",
                    errors: { "409": errorResponse },
                },
                "Authentication"
            ),
        },
        "/api/auth/login": {
            post: route(
                "Log in",
                "200",
                "User authenticated.",
                {
                    public: true,
                    body: "Credentials",
                    successSchema: "AuthResult",
                },
                "Authentication"
            ),
        },
        "/api/auth/me": {
            get: route(
                "Get the authenticated user",
                "200",
                "Current user and profile.",
                { successSchema: "MeResult" },
                "Authentication"
            ),
        },
        "/api/profile": {
            get: route(
                "Get profile and computed nutrition values",
                "200",
                "Profile details, onboarding state, and computed BMI.",
                { successSchema: "ProfileResult" },
                "Profile"
            ),
            put: route(
                "Create or partially update the profile",
                "200",
                "Saved profile and computed nutrition values.",
                {
                    body: "ProfileInput",
                    successSchema: "ProfileResult",
                },
                "Profile"
            ),
        },
        "/api/profile/preview": {
            post: route(
                "Preview nutrition estimates",
                "200",
                "Estimated BMI, calorie target, protein target, and goal weight.",
                {
                    body: "NutritionPreviewInput",
                    successSchema: "JsonObject",
                },
                "Profile"
            ),
        },
        "/api/food": {
            get: route(
                "Search available foods",
                "200",
                "Global foods and the authenticated user's custom foods.",
                {
                    query: [searchParameter],
                    successSchema: "FoodList",
                },
                "Food"
            ),
            post: route(
                "Create a custom food",
                "201",
                "Custom food created.",
                {
                    body: "FoodInput",
                    successSchema: "Food",
                },
                "Food"
            ),
        },
        "/api/food/calculate": {
            post: route(
                "Calculate nutrition for a food quantity",
                "200",
                "Food and scaled nutrition values.",
                {
                    body: "FoodCalculationInput",
                    successSchema: "JsonObject",
                },
                "Food"
            ),
        },
        "/api/food/log": {
            post: route(
                "Add a food to a meal log",
                "201",
                "Food log with the added item.",
                {
                    body: "SingleFoodLogInput",
                    successSchema: "JsonObject",
                },
                "Food"
            ),
            get: route(
                "Get food logs for a calendar date",
                "200",
                "Logs and totals for the requested date.",
                {
                    query: [{
                        name: "date",
                        in: "query",
                        required: false,
                        description: "Calendar date in YYYY-MM-DD format; defaults to today.",
                        schema: { type: "string", format: "date" },
                    }],
                    successSchema: "JsonObject",
                },
                "Food"
            ),
        },
        "/api/food/log/today": {
            get: route(
                "Get today's food logs and nutrition totals",
                "200",
                "Today's logs and nutrition totals.",
                { successSchema: "JsonObject" },
                "Food"
            ),
        },
        "/api/food/log/item/{itemId}": {
            delete: route(
                "Remove a food item from a log",
                "200",
                "Food item removed.",
                {
                    params: [itemIdParameter],
                    successSchema: "Message",
                },
                "Food"
            ),
        },
        "/api/food-logs/today": {
            get: route(
                "Get today's food logs and totals",
                "200",
                "Today's logs and calorie/protein totals.",
                { successSchema: "JsonObject" },
                "Food logs"
            ),
        },
        "/api/food-logs/weekly": {
            get: route(
                "Get the seven-day nutrition summary",
                "200",
                "Weekly totals, targets, daily values, and meal breakdown.",
                { successSchema: "JsonObject" },
                "Food logs"
            ),
        },
        "/api/food-logs/foods": {
            get: route(
                "Search foods available for food logging",
                "200",
                "Global foods and the authenticated user's custom foods.",
                {
                    query: [searchParameter],
                    successSchema: "FoodList",
                },
                "Food logs"
            ),
        },
        "/api/food-logs": {
            post: route(
                "Create a food log with one or more items",
                "201",
                "Food log created.",
                {
                    body: "FoodLogInput",
                    successSchema: "JsonObject",
                },
                "Food logs"
            ),
        },
        "/api/food-logs/{id}": {
            delete: route(
                "Delete an owned food log",
                "200",
                "Food log deleted.",
                {
                    params: [idParameter],
                    successSchema: "Message",
                },
                "Food logs"
            ),
        },
        "/api/pantry/summary": {
            get: route(
                "Get pantry expiry summary",
                "200",
                "Total items and expiry counts.",
                { successSchema: "JsonObject" },
                "Pantry"
            ),
        },
        "/api/pantry": {
            get: route(
                "List pantry items",
                "200",
                "Pantry items owned by the authenticated user.",
                { successSchema: "JsonObject" },
                "Pantry"
            ),
            post: route(
                "Create a pantry item",
                "201",
                "Pantry item created.",
                {
                    body: "PantryItemInput",
                    successSchema: "JsonObject",
                },
                "Pantry"
            ),
        },
        "/api/pantry/{id}": {
            put: route(
                "Update an owned pantry item",
                "200",
                "Pantry item updated.",
                {
                    params: [idParameter],
                    body: "PantryItemUpdate",
                    successSchema: "JsonObject",
                },
                "Pantry"
            ),
            delete: route(
                "Delete an owned pantry item",
                "200",
                "Pantry item deleted.",
                {
                    params: [idParameter],
                    successSchema: "Message",
                },
                "Pantry"
            ),
        },
        "/api/recipes": {
            get: route(
                "List and filter active recipes",
                "200",
                "Active recipes matching optional filters.",
                {
                    query: [
                        {
                            name: "mealType",
                            in: "query",
                            required: false,
                            schema: {
                                type: "string",
                                enum: ["BREAKFAST", "LUNCH", "DINNER", "SNACK"],
                            },
                        },
                        searchParameter,
                    ],
                    successSchema: "JsonObject",
                },
                "Recipes"
            ),
        },
        "/api/recipes/recommendations": {
            get: route(
                "Get personalized recipe recommendations",
                "200",
                "Recipes filtered for profile preferences and allergies.",
                { successSchema: "JsonObject" },
                "Recipes"
            ),
        },
        "/api/shopping-list": {
            get: route(
                "List shopping items",
                "200",
                "Shopping items owned by the authenticated user.",
                { successSchema: "JsonObject" },
                "Shopping list"
            ),
            post: route(
                "Add a shopping item",
                "201",
                "Shopping item created or matched against pantry quantities.",
                {
                    body: "ShoppingItemInput",
                    successSchema: "JsonObject",
                },
                "Shopping list"
            ),
        },
        "/api/shopping-list/{id}": {
            put: route(
                "Update an owned shopping item",
                "200",
                "Shopping item updated.",
                {
                    params: [idParameter],
                    body: "ShoppingItemUpdate",
                    successSchema: "JsonObject",
                },
                "Shopping list"
            ),
            delete: route(
                "Delete an owned shopping item",
                "200",
                "Shopping item deleted.",
                {
                    params: [idParameter],
                    successSchema: "Message",
                },
                "Shopping list"
            ),
        },
        "/api/shopping-list/generate": {
            post: route(
                "Generate shopping items from recipes",
                "200",
                "Shopping items aggregated from the selected recipes.",
                {
                    body: "GenerateShoppingListInput",
                    successSchema: "JsonObject",
                },
                "Shopping list"
            ),
        },
        "/api/ai-insights/weekly": {
            post: route(
                "Generate AI nutrition insights for the last seven days",
                "200",
                "Weekly AI-generated nutrition insights.",
                {
                    successSchema: "JsonObject",
                    errors: {
                        "500": {
                            description: "AI insight generation failed.",
                            content: {
                                "application/json": {
                                    schema: { $ref: "#/components/schemas/ApiError" },
                                },
                            },
                        },
                    },
                },
                "AI insights"
            ),
        },
    },
    components: {
        securitySchemes: {
            bearerAuth: {
                type: "http",
                scheme: "bearer",
                bearerFormat: "JWT",
                description: "Use the token returned by registration or login.",
            },
        },
        schemas: {
            ApiError: {
                type: "object",
                required: ["error", "code", "requestId"],
                properties: {
                    error: { type: "string" },
                    code: { type: "string" },
                    requestId: { type: "string", format: "uuid" },
                    details: {},
                },
            },
            HealthError: {
                type: "object",
                required: ["ok", "db", "message", "error", "code", "requestId"],
                properties: {
                    ok: { type: "boolean", example: false },
                    db: { type: "string", example: "error" },
                    message: { type: "string", example: "Database unavailable" },
                    error: { type: "string" },
                    code: { type: "string" },
                    requestId: { type: "string", format: "uuid" },
                },
            },
            JsonObject: {
                type: "object",
                description: "Endpoint-specific JSON response.",
                additionalProperties: true,
            },
            Message: {
                type: "object",
                properties: { message: { type: "string" } },
            },
            Health: {
                type: "object",
                required: ["ok", "db", "service"],
                properties: {
                    ok: { type: "boolean", example: true },
                    db: { type: "string", example: "connected" },
                    service: { type: "string", example: "platewise-api" },
                },
            },
            Credentials: {
                type: "object",
                required: ["email", "password"],
                properties: {
                    email: { type: "string", format: "email" },
                    password: {
                        type: "string",
                        format: "password",
                        minLength: 6,
                        description: "Never include real credentials in documentation examples.",
                    },
                },
            },
            AuthResult: {
                type: "object",
                properties: {
                    message: { type: "string" },
                    user: { $ref: "#/components/schemas/User" },
                    profile: { nullable: true, type: "object", additionalProperties: true },
                    onboardingComplete: { type: "boolean" },
                    token: { type: "string", description: "JWT bearer token." },
                },
            },
            MeResult: {
                type: "object",
                properties: {
                    user: { $ref: "#/components/schemas/User" },
                    profile: { nullable: true, type: "object", additionalProperties: true },
                    onboardingComplete: { type: "boolean" },
                },
            },
            User: {
                type: "object",
                properties: {
                    id: { type: "string" },
                    email: { type: "string", format: "email" },
                    createdAt: { type: "string", format: "date-time" },
                },
            },
            ProfileInput: {
                type: "object",
                description: "All fields are optional; null clears nullable profile fields.",
                properties: {
                    age: { type: "integer", minimum: 13, maximum: 120, nullable: true },
                    heightCm: { type: "number", exclusiveMinimum: 0, nullable: true },
                    currentWeight: { type: "number", exclusiveMinimum: 0, nullable: true },
                    activityLevel: {
                        type: "string",
                        enum: ["sedentary", "light", "moderate", "active"],
                        nullable: true,
                    },
                    goalType: {
                        type: "string",
                        enum: ["gain", "lose", "maintain"],
                        nullable: true,
                    },
                    targetWeight: { type: "number", exclusiveMinimum: 0, nullable: true },
                    calorieTarget: { type: "integer", minimum: 800, maximum: 8000, nullable: true },
                    proteinTarget: { type: "integer", minimum: 20, maximum: 400, nullable: true },
                    weeklyBudget: { type: "integer", minimum: 0, nullable: true },
                    allergies: { type: "array", maxItems: 30, items: { type: "string", minLength: 1, maxLength: 50 } },
                    dietaryPreferences: {
                        type: "array",
                        maxItems: 10,
                        items: { type: "string", enum: ["vegetarian", "vegan", "gluten-free", "dairy-free", "pescatarian", "halal"] },
                    },
                },
                additionalProperties: false,
            },
            ProfileResult: {
                type: "object",
                properties: {
                    profile: { nullable: true, type: "object", additionalProperties: true },
                    onboardingComplete: { type: "boolean" },
                    bmi: { type: "number", nullable: true },
                    bmiCategory: { type: "string", nullable: true },
                    bmiCategoryLabel: { type: "string", nullable: true },
                },
            },
            NutritionPreviewInput: {
                type: "object",
                required: ["heightCm", "currentWeight", "age", "activityLevel"],
                properties: {
                    heightCm: { type: "number", exclusiveMinimum: 0 },
                    currentWeight: { type: "number", exclusiveMinimum: 0 },
                    age: { type: "integer", minimum: 13, maximum: 120 },
                    activityLevel: { type: "string", enum: ["sedentary", "light", "moderate", "active"] },
                    goalType: { type: "string", enum: ["gain", "lose", "maintain"] },
                    targetWeight: { type: "number", exclusiveMinimum: 0 },
                },
                additionalProperties: false,
            },
            FoodInput: {
                type: "object",
                required: ["name", "servingGrams", "calories", "protein"],
                properties: {
                    name: { type: "string", minLength: 2, maxLength: 100 },
                    category: { type: "string", maxLength: 50 },
                    servingGrams: { type: "number", exclusiveMinimum: 0 },
                    calories: { type: "number", minimum: 0 },
                    protein: { type: "number", minimum: 0 },
                    carbs: { type: "number", minimum: 0 },
                    fat: { type: "number", minimum: 0 },
                },
                additionalProperties: false,
            },
            Food: {
                type: "object",
                properties: {
                    id: { type: "string" },
                    name: { type: "string" },
                    category: { type: "string", nullable: true },
                    servingUnit: { type: "string" },
                    servingGrams: { type: "number" },
                    calories: { type: "number" },
                    protein: { type: "number" },
                    carbs: { type: "number", nullable: true },
                    fat: { type: "number", nullable: true },
                    isCustom: { type: "boolean" },
                },
            },
            FoodList: {
                type: "array",
                items: { $ref: "#/components/schemas/Food" },
            },
            FoodCalculationInput: {
                type: "object",
                required: ["foodId", "grams"],
                properties: {
                    foodId: { type: "string", minLength: 1 },
                    grams: { type: "number", exclusiveMinimum: 0, maximum: 10000 },
                },
            },
            SingleFoodLogInput: {
                type: "object",
                required: ["date", "mealType", "foodId", "grams"],
                properties: {
                    date: { type: "string", format: "date" },
                    mealType: { type: "string", enum: ["BREAKFAST", "LUNCH", "DINNER", "SNACK"] },
                    foodId: { type: "string", minLength: 1 },
                    grams: { type: "number", exclusiveMinimum: 0, maximum: 10000 },
                    notes: { type: "string", maxLength: 500 },
                },
            },
            FoodLogInput: {
                type: "object",
                required: ["mealType", "items"],
                properties: {
                    mealType: { type: "string", enum: ["BREAKFAST", "LUNCH", "DINNER", "SNACK"] },
                    date: { type: "string", format: "date", description: "Optional calendar date, YYYY-MM-DD. Defaults to now." },
                    notes: { type: "string", maxLength: 500 },
                    items: {
                        type: "array",
                        minItems: 1,
                        items: {
                            type: "object",
                            required: ["foodId", "grams"],
                            properties: {
                                foodId: { type: "string", minLength: 1 },
                                grams: { type: "number", exclusiveMinimum: 0 },
                            },
                        },
                    },
                },
            },
            PantryItemInput: {
                type: "object",
                required: ["name", "quantity"],
                properties: {
                    name: { type: "string", minLength: 1, maxLength: 100 },
                    category: { type: "string", nullable: true },
                    quantity: { type: "number", exclusiveMinimum: 0 },
                    unit: { type: "string", minLength: 1, maxLength: 20, default: "g" },
                    expiryDate: { type: "string", format: "date", nullable: true },
                    foodId: { type: "string", nullable: true },
                },
            },
            PantryItemUpdate: {
                type: "object",
                minProperties: 1,
                properties: {
                    name: { type: "string", minLength: 1, maxLength: 100 },
                    category: { type: "string", nullable: true },
                    quantity: { type: "number", exclusiveMinimum: 0 },
                    unit: { type: "string", minLength: 1, maxLength: 20 },
                    expiryDate: { type: "string", format: "date", nullable: true },
                },
            },
            ShoppingItemInput: {
                type: "object",
                required: ["name"],
                properties: {
                    name: { type: "string", minLength: 1, maxLength: 100 },
                    quantity: { type: "number", exclusiveMinimum: 0, nullable: true },
                    unit: { type: "string", minLength: 1, maxLength: 30, default: "item" },
                },
            },
            ShoppingItemUpdate: {
                type: "object",
                minProperties: 1,
                properties: {
                    name: { type: "string", minLength: 1, maxLength: 100 },
                    quantity: { type: "number", exclusiveMinimum: 0, nullable: true },
                    unit: { type: "string", minLength: 1, maxLength: 30 },
                    isPurchased: { type: "boolean" },
                },
            },
            GenerateShoppingListInput: {
                type: "object",
                required: ["recipeIds"],
                properties: {
                    recipeIds: {
                        type: "array",
                        minItems: 1,
                        items: { type: "string", minLength: 1 },
                    },
                },
            },
        },
        responses: {
            ApiError: errorResponse,
        },
    },
};
