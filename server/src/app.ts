import express from "express";
import cors from "cors";
import { prisma } from "./lib/prisma.js";
import authRoutes from "./routes/auth.js";
import profileRoutes from "./routes/profile.js";
import foodRoutes from "./routes/food.js";
import foodLogRoutes from "./routes/foodLog.js";
import pantryRoutes from "./routes/pantry.js";
import recipeRoutes from "./routes/recipes.js";
import shoppingListRoutes from "./routes/shoppingList.js";
import aiInsightsRoutes from "./routes/aiInsights.js";
import { ApiError, errorHandler } from "./middleware/errorHandler.js";
import swaggerUi from "swagger-ui-express";
import { openApiSpec } from "./docs/openapi.js";

const app = express();
app.use(cors());
app.use(express.json());

app.get("/api/health", async (_req, _res, next) => {
    try {
        await prisma.user.count();
        return _res.json({ ok: true, db: "connected", service: "platewise-api" });
    } catch (error) {
        return next(
            new ApiError(
                503,
                "Database unavailable",
                "SERVICE_UNAVAILABLE",
                {
                    cause: error,
                    response: {
                        ok: false,
                        db: "error",
                        message: "Database unavailable",
                    },
                }
            )
        );
    }
});

app.use("/api/auth", authRoutes);
app.use("/api/profile", profileRoutes);
app.use("/api/food", foodRoutes);
app.use("/api/food-logs", foodLogRoutes);
app.use("/api/pantry", pantryRoutes);
app.use("/api/recipes", recipeRoutes);
app.use("/api/shopping-list", shoppingListRoutes);
app.use("/api/ai-insights", aiInsightsRoutes);

app.get("/api/docs.json", (_req, res) => {
    res.json(openApiSpec);
});
app.use("/api/docs", swaggerUi.serve, swaggerUi.setup(openApiSpec));

app.use((_req, _res, next) => {
    next(new ApiError(404, "Route not found.", "NOT_FOUND"));
});
app.use(errorHandler);

export default app;
