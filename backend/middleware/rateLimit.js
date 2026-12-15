
const crypto = require("node:crypto");
const pool = require("../config/db");

function createRateLimiter({ key, windowMs, max }) {
    if (!key || typeof key !== "string") {
        throw new Error("Rate limiter requires a valid route key.");
    }

    if (!Number.isInteger(windowMs) || windowMs <= 0) {
        throw new Error("Rate limiter windowMs must be a positive integer.");
    }

    if (!Number.isInteger(max) || max <= 0) {
        throw new Error("Rate limiter max must be a positive integer.");
    }

    return async (req, res, next) => {
        try {
            const salt = process.env.RATE_LIMIT_SALT;

            // Never use a predictable fallback salt in production.
            if (!salt && process.env.NODE_ENV === "production") {
                console.error("RATE_LIMIT_SALT is not configured.");

                return res.status(503).json({
                    success: false,
                    message: "Request protection is not configured."
                });
            }

            const ip =
                req.ip ||
                req.socket?.remoteAddress ||
                "unknown";

            // Hash IP addresses instead of storing raw IPs.
            const ipHash = crypto
                .createHmac(
                    "sha256",
                    salt || "llm-cost-optimizer-development"
                )
                .update(ip)
                .digest("hex");

            const now = Date.now();

            // Fixed time-window calculation.
            const bucketStart =
                Math.floor(now / windowMs) * windowMs;

            const windowStart = new Date(bucketStart);

            const result = await pool.query(
                `
                INSERT INTO public.api_rate_limits (
                    ip_hash,
                    route_key,
                    window_start,
                    request_count
                )
                VALUES ($1, $2, $3, 1)

                ON CONFLICT (ip_hash, route_key)
                DO UPDATE SET
                    request_count = CASE
                        WHEN api_rate_limits.window_start = EXCLUDED.window_start
                        THEN api_rate_limits.request_count + 1
                        ELSE 1
                    END,
                    window_start = EXCLUDED.window_start

                RETURNING request_count
                `,
                [ipHash, key, windowStart]
            );

            const count = Number(result.rows[0].request_count);

            const retryAfter = Math.max(
                1,
                Math.ceil(
                    (bucketStart + windowMs - now) / 1000
                )
            );

            // Rate-limit response headers.
            res.setHeader("RateLimit-Limit", max);
            res.setHeader(
                "RateLimit-Remaining",
                Math.max(0, max - count)
            );
            res.setHeader("RateLimit-Reset", retryAfter);

            // Reject requests exceeding the configured limit.
            if (count > max) {
                res.setHeader("Retry-After", retryAfter);

                return res.status(429).json({
                    success: false,
                    code: "RATE_LIMIT_EXCEEDED",
                    message: "Too many requests. Please try again later.",
                    retryAfterSeconds: retryAfter
                });
            }

            return next();

        } catch (error) {
            console.error(
                "Rate limiter database error:",
                error.message
            );

            // Fail closed if request protection cannot be verified.
            return res.status(503).json({
                success: false,
                code: "RATE_LIMIT_UNAVAILABLE",
                message: "Request protection is temporarily unavailable."
            });
        }
    };
}

module.exports = createRateLimiter;
