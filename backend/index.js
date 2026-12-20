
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

if (process.env.TRUST_PROXY === "true") {
    app.set("trust proxy", 1);
}

const allowedOrigins = (
    process.env.CORS_ORIGINS || "http://localhost:5173"
)
    .split(",")
    .map(origin => origin.trim())
    .filter(Boolean);

app.use(cors({
    origin(origin, callback) {
        if (!origin || allowedOrigins.includes(origin)) {
            return callback(null, true);
        }

        return callback(new Error("Origin not allowed by CORS"));
    }
}));

app.use(express.json({ limit: "100kb" }));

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

// Health check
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

// API routes
app.use("/api/workloads", workloadRoutes);
app.use("/api/models", modelRoutes);
app.use("/api/reports", reportRoutes);

// Lead routes
if (process.env.NODE_ENV === "test") {
    app.use("/api/leads", leadRoutes);
} else {
    app.use("/api/leads", leadLimiter, leadRoutes);
}

// AI intake routes
app.use("/api/intake", intakeLimiter, intakeRoutes);

// 404 handler
app.use((req, res) => {
    res.status(404).json({
        success: false,
        message: `Route not found: ${req.method} ${req.originalUrl}`
    });
});

// Error handler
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

const PORT = process.env.PORT || 5000;

if (require.main === module) {
    app.listen(PORT, "0.0.0.0", () => {
        console.log(`Server running on port ${PORT}`);
    });
}

module.exports = app;
