import { rateLimit } from "express-rate-limit";

/**
 * NOTE: express-rate-limit uses an in-memory store by default.
 * That is suitable for a single development instance only.
 * For production multi-instance deployments, configure a shared store
 * (e.g., rate-limit-redis backed by Redis).
 */

const positiveIntEnv = (name, fallback) => {
    const raw = process.env[name];
    if (raw === undefined || raw === "") return fallback;
    const parsed = Number(raw);
    return Number.isInteger(parsed) && parsed > 0 ? parsed : fallback;
};

const createAuthRateLimiter = ({ windowMs, limit, code, message }) =>
    rateLimit({
        windowMs,
        limit,
        standardHeaders: "draft-8",
        legacyHeaders: false,
        handler: (req, res) => {
            res.status(429).json({
                success: false,
                error: {
                    code,
                    message,
                },
            });
        },
    });

const DEFAULT_WINDOW_MS = positiveIntEnv("AUTH_RATE_LIMIT_WINDOW_MS", 15 * 60 * 1000);

export const loginRateLimiter = createAuthRateLimiter({
    windowMs: positiveIntEnv("LOGIN_RATE_LIMIT_WINDOW_MS", DEFAULT_WINDOW_MS),
    limit: positiveIntEnv("LOGIN_RATE_LIMIT_MAX", 5),
    code: "RATE_LIMIT_EXCEEDED",
    message: "Too many login attempts. Please try again later.",
});

export const otpSendRateLimiter = createAuthRateLimiter({
    windowMs: positiveIntEnv("OTP_SEND_RATE_LIMIT_WINDOW_MS", DEFAULT_WINDOW_MS),
    limit: positiveIntEnv("OTP_SEND_RATE_LIMIT_MAX", 3),
    code: "RATE_LIMIT_EXCEEDED",
    message: "Too many OTP requests. Please try again later.",
});

export const otpVerifyRateLimiter = createAuthRateLimiter({
    windowMs: positiveIntEnv("OTP_VERIFY_RATE_LIMIT_WINDOW_MS", DEFAULT_WINDOW_MS),
    limit: positiveIntEnv("OTP_VERIFY_RATE_LIMIT_MAX", 5),
    code: "RATE_LIMIT_EXCEEDED",
    message: "Too many OTP verification attempts. Please try again later.",
});
