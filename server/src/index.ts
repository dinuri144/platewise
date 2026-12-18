import dotenv from "dotenv";
import app from "./app.js";
import { logger } from "./lib/logger.js";

dotenv.config();

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
    logger.info(
        { event: "server.started", port: PORT },
        "PlateWise API started"
    );
});