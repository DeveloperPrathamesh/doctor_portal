import pool from "../config/database.js";
import { verifyAccessToken, ACCESS_COOKIE_NAME } from "../utils/tokens.js";
import {
    findUserById,
    findUserRoles,
    findUserPermissions,
} from "../repositories/auth.repository.js";

export const requireAuth = async (req, res, next) => {
    try {
        const token = req.cookies?.[ACCESS_COOKIE_NAME];
        if (!token) {
            return res.status(401).json({
                success: false,
                error: {
                    code: "AUTH_REQUIRED",
                    message: "Authentication required.",
                },
            });
        }

        let decoded;
        try {
            decoded = verifyAccessToken(token);
        } catch (err) {
            const isExpired = err?.name === "TokenExpiredError";
            return res.status(401).json({
                success: false,
                error: {
                    code: isExpired ? "ACCESS_TOKEN_EXPIRED" : "INVALID_ACCESS_TOKEN",
                    message: isExpired
                        ? "Access token has expired. Please refresh your session."
                        : "Invalid authentication token.",
                },
            });
        }

        const userId = Number(decoded.sub);
        if (!Number.isInteger(userId) || userId <= 0) {
            return res.status(401).json({
                success: false,
                error: {
                    code: "INVALID_ACCESS_TOKEN",
                    message: "Invalid authentication token.",
                },
            });
        }

        const user = await findUserById(pool, userId);
        if (!user) {
            return res.status(401).json({
                success: false,
                error: {
                    code: "INVALID_ACCESS_TOKEN",
                    message: "User account not found.",
                },
            });
        }

        if (user.account_status !== "ACTIVE") {
            return res.status(403).json({
                success: false,
                error: {
                    code: "ACCOUNT_NOT_ACTIVE",
                    message: "Account is not active.",
                },
            });
        }

        const roles = await findUserRoles(pool, user.id);
        const permissions = await findUserPermissions(pool, user.id);

        req.user = {
            id: user.id,
            fullName: user.full_name,
            phoneNumber: user.phone_number,
            email: user.email,
            accountStatus: user.account_status,
            roles,
            permissions,
        };

        return next();
    } catch (error) {
        console.error("[requireAuth] Unexpected error:", {
            name: error?.name,
            code: error?.code,
        });
        return res.status(500).json({
            success: false,
            error: {
                code: "INTERNAL_SERVER_ERROR",
                message: "Unable to verify authentication.",
            },
        });
    }
};
