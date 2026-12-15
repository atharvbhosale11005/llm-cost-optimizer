
require("dotenv").config();

const express = require("express");
const cors = require("cors");
const pool = require("./config/db");

const app = express();

app.use(cors({
    origin: "http://localhost:5173"
}));

app.use(express.json());

// Basic API
app.get("/api/health", (req, res) => {
    res.status(200).json({
        success: true,
        message: "LLM Cost Optimizer Backend is running!"
    });
});

// Database health check
app.get("/api/db-health", async (req, res) => {
    try {
        const result = await pool.query(
            "SELECT NOW() AS current_time"
        );

        res.status(200).json({
            success: true,
            message: "Supabase PostgreSQL connected successfully!",
            databaseTime: result.rows[0].current_time
        });

    } catch (error) {
        console.error("Database error:", error.message);

        res.status(500).json({
            success: false,
            message: "Database connection failed"
        });
    }
});

const PORT = process.env.PORT || 5000;

app.listen(PORT, () => {
    console.log(`Server running on port ${PORT}`);
});
