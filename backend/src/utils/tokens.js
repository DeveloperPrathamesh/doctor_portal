import crypto from "crypto";
import jwt from "jsonwebtoken";

const parseDurationMs = (value, fallbackMs) => {
    if (!value || typeof value !== "string") return fallbackMs;
    const match = value.trim().match(/^(\d+)([smhd])$/i);
    if (!match) return fallbackMs;
    const amount = Number(match[1]);
    const unit = match[2].toLowerCase();
    const multipliers = {
        s: 1000,
        m: 60 * 1000,
        h: 60 * 60 * 1000,
        d: 24 * 60 * 60 * 1000,
    };
    return amount * multipliers[unit];
};

const getAccessSecret = () => {
    const secret = process.env.JWT_ACCESS_SECRET;
    if (!secret || secret.trim().length < 32) {
        throw new Error("JWT_ACCESS_SECRET must be set and at least 32 characters long.");
    }
    return secret;
};

export const signAccessToken = ({ userId, roles }) => {
    const expiresIn = process.env.JWT_ACCESS_EXPIRES_IN || "15m";
    return jwt.sign(
        {
            sub: String(userId),
            roles,
        },
        getAccessSecret(),
        { expiresIn }
    );
};

export const verifyAccessToken = (token) => jwt.verify(token, getAccessSecret());

export const generateRefreshToken = () => crypto.randomBytes(48).toString("hex");

export const hashRefreshToken = (rawToken) =>
    crypto.createHash("sha256").update(rawToken).digest("hex");

export const generateTokenFamilyId = () => crypto.randomUUID();

export const getAccessTokenMaxAgeMs = () =>
    parseDurationMs(process.env.JWT_ACCESS_EXPIRES_IN, 15 * 60 * 1000);

export const getRefreshTokenMaxAgeMs = () =>
    parseDurationMs(process.env.JWT_REFRESH_EXPIRES_IN, 7 * 24 * 60 * 60 * 1000);

export const getRefreshTokenExpiryDate = () =>
    new Date(Date.now() + getRefreshTokenMaxAgeMs());

const baseCookieOptions = () => ({
    httpOnly: true,
    secure: process.env.COOKIE_SECURE === "true",
    sameSite: "lax",
});

export const getAccessCookieOptions = () => ({
    ...baseCookieOptions(),
    maxAge: getAccessTokenMaxAgeMs(),
    path: "/",
});

export const getRefreshCookieOptions = () => ({
    ...baseCookieOptions(),
    maxAge: getRefreshTokenMaxAgeMs(),
    path: "/api/v1/auth",
});

export const ACCESS_COOKIE_NAME = "hb_access_token";
export const REFRESH_COOKIE_NAME = "hb_refresh_token";
