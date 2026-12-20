
require("dotenv").config();

const { Pool } = require("pg");

if (!process.env.DATABASE_URL) {
    throw new Error("DATABASE_URL environment variable is missing.");
}

const pool = new Pool({
    connectionString: process.env.DATABASE_URL,

    // Supabase PostgreSQL SSL connection
    ssl: {
        rejectUnauthorized: false
    },

    // Production connection management
    max: 10,
    idleTimeoutMillis: 30000,
    connectionTimeoutMillis: 10000
});

pool.on("error", (error) => {
    console.error("Unexpected PostgreSQL pool error:", error.message);
});

module.exports = pool;
