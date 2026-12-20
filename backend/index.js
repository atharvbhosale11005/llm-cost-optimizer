
require("dotenv").config();

const express = require("express");
const cors = require("cors");
const pool = require("./config/db");

const workloadRoutes = require("./routes/workloadRoutes");
const modelRoutes = require("./routes/modelRoutes");
const reportRoutes = require("./routes/reportRoutes");
const leadRoutes = require("./routes/leadRoutes");
const intakeRoutes = require("./routes/intakeRoutes");

const createRateLimiter = require("./middleware/rateLimit");

const app = express();

// Render runs behind a reverse proxy.
app.set("trust proxy", 1);

// Allowed frontend origins.
// Configure CORS_ORIGINS in Render environment variables.
const allowedOrigins = (
    process.env.CORS_ORIGINS || ""
)
    .split(",")
    .map(origin => origin.trim().replace(/\/+$/, ""))
    .filter(Boolean);

// CORS configuration
app.use(
    cors({
        origin(origin, callback) {
            // Allow requests without an Origin header
            // (health checks and server-to-server requests).
            if (!origin) {
                return callback(null, true);
            }

            const normalizedOrigin = origin.replace(/\/+$/, "");

            if (allowedOrigins.includes(normalizedOrigin)) {
                return callback(null, true);
            }

            return callback(new Error("Origin not allowed by CORS"));
        },
        methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
        allowedHeaders: ["Content-Type", "Authorization"],
        credentials: false
    })
);

app.use(express.json({ limit: "100kb" }));

// Rate limiters
const leadLimiter = createRateLimiter({
    key: "lead-capture",
    windowMs: 15 * 60 * 1000,
    max: 10
});

const intakeLimiter = createRateLimiter({
    key: "ai-intake",
    windowMs: 15 * 60 * 1000,
    max: 10
});

// Backend health check
app.get("/api/health", (req, res) => {
    res.status(200).json({
        success: true,
        message: "LLM Cost Optimizer Backend is running!"
    });
});

// Supabase database health check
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

// API routes
app.use("/api/workloads", workloadRoutes);
app.use("/api/models", modelRoutes);
app.use("/api/reports", reportRoutes);

// Lead capture routes
app.use("/api/leads", leadLimiter, leadRoutes);

// AI intake routes
app.use("/api/intake", intakeLimiter, intakeRoutes);

// 404 handler
app.use((req, res) => {
    res.status(404).json({
        success: false,
        message: `Route not found: ${req.method} ${req.originalUrl}`
    });
});

// Global error handler
app.use((error, req, res, next) => {
    if (res.headersSent) {
        return next(error);
    }

    if (error instanceof SyntaxError && error.status === 400) {
        return res.status(400).json({
            success: false,
            message: "Invalid JSON request body."
        });
    }

    if (error.message === "Origin not allowed by CORS") {
        return res.status(403).json({
            success: false,
            message: "Origin not allowed."
        });
    }

    console.error("Unhandled API error:", error.message);

    return res.status(500).json({
        success: false,
        message: "Internal server error."
    });
});

// Render assigns the PORT environment variable.
const PORT = process.env.PORT || 5000;

if (require.main === module) {
    app.listen(PORT, "0.0.0.0", () => {
        console.log(`Server running on port ${PORT}`);
    });
}

module.exports = app;
