import app from "./app.js";
import pool from "./config/database.js";
import dotenv from "dotenv";
dotenv.config();

const PORT = process.env.PORT || 5000;

const startServer = async () => {
    try {
        const connection = await pool.getConnection();

        await connection.ping();
        connection.release();

        console.log("MySQL database connected successfully");

        app.listen(PORT, () => {
            console.log(`HealthBridge API running on port ${PORT}`);
        });

    } catch (error) {
        console.error("Failed to start server:", error.message);
        process.exit(1);
    }
};

startServer();