import {
    registerPatientSchema,
    registerDoctorSchema,
    loginSchema,
    sendOtpSchema,
    verifyOtpSchema,
} from "../validators/auth.validators.js";
import {
    registerPatient,
    registerDoctor,
    loginUser,
    refreshAuthSession,
    logoutUser,
    sendPhoneVerificationOtp,
    verifyPhoneOtp,
    AuthServiceError,
} from "../services/auth.service.js";
import {
    ACCESS_COOKIE_NAME,
    REFRESH_COOKIE_NAME,
    getAccessCookieOptions,
    getRefreshCookieOptions,
} from "../utils/tokens.js";

export const registerPatientController = async (req, res) => {
    const parsed = registerPatientSchema.safeParse(req.body);

    if (!parsed.success) {
        return res.status(400).json({
            success: false,
            error: {
                code: "VALIDATION_ERROR",
                message: "Validation failed",
                details: parsed.error.issues.map((issue) => ({
                    field: issue.path.join(".") || "body",
                    message: issue.message,
                })),
            },
        });
    }

    try {
        const data = await registerPatient(parsed.data);

        return res.status(201).json({
            success: true,
            message:
                data.nextStep === "LOGIN_READY"
                    ? "Patient account created successfully. You can now sign in."
                    : "Patient account registered. Phone verification required before login.",
            data,
        });
    } catch (error) {
        if (error instanceof AuthServiceError) {
            return res.status(error.statusCode).json({
                success: false,
                error: {
                    code: error.code,
                    message: error.message,
                },
            });
        }

        // Log only safe error metadata — never log request body, passwords, or hashes
        console.error("[registerPatient] Unexpected error:", {
            name: error?.name,
            code: error?.code,
        });

        return res.status(500).json({
            success: false,
            error: {
                code: "INTERNAL_SERVER_ERROR",
                message: "Unable to complete registration at this time.",
            },
        });
    }
};

export const registerDoctorController = async (req, res) => {
    const parsed = registerDoctorSchema.safeParse(req.body);

    if (!parsed.success) {
        return res.status(400).json({
            success: false,
            error: {
                code: "VALIDATION_ERROR",
                message: "Validation failed",
                details: parsed.error.issues.map((issue) => ({
                    field: issue.path.join(".") || "body",
                    message: issue.message,
                })),
            },
        });
    }

    try {
        const data = await registerDoctor(parsed.data);

        return res.status(201).json({
            success: true,
            message:
                data.nextStep === "LOGIN_READY"
                    ? "Doctor account created successfully. You can now sign in."
                    : "Doctor account registered. Phone verification required before login.",
            data,
        });
    } catch (error) {
        if (error instanceof AuthServiceError) {
            return res.status(error.statusCode).json({
                success: false,
                error: {
                    code: error.code,
                    message: error.message,
                },
            });
        }

        console.error("[registerDoctor] Unexpected error:", {
            name: error?.name,
            code: error?.code,
        });

        return res.status(500).json({
            success: false,
            error: {
                code: "INTERNAL_SERVER_ERROR",
                message: "Unable to complete registration at this time.",
            },
        });
    }
};

export const loginController = async (req, res) => {
    const parsed = loginSchema.safeParse(req.body);

    if (!parsed.success) {
        return res.status(400).json({
            success: false,
            error: {
                code: "VALIDATION_ERROR",
                message: "Validation failed",
                details: parsed.error.issues.map((issue) => ({
                    field: issue.path.join(".") || "body",
                    message: issue.message,
                })),
            },
        });
    }

    try {
        const userAgent = req.get("user-agent")?.slice(0, 500) || null;
        const ipAddress = req.ip?.slice(0, 45) || null;

        const { user, accessToken, refreshToken } = await loginUser({
            identifier: parsed.data.identifier,
            password: parsed.data.password,
            userAgent,
            ipAddress,
        });

        res.cookie(ACCESS_COOKIE_NAME, accessToken, getAccessCookieOptions());
        res.cookie(REFRESH_COOKIE_NAME, refreshToken, getRefreshCookieOptions());

        return res.status(200).json({
            success: true,
            message: "Login successful.",
            data: { user },
        });
    } catch (error) {
        if (error instanceof AuthServiceError) {
            return res.status(error.statusCode).json({
                success: false,
                error: {
                    code: error.code,
                    message: error.message,
                },
            });
        }

        console.error("[login] Unexpected error:", {
            name: error?.name,
            code: error?.code,
        });

        return res.status(500).json({
            success: false,
            error: {
                code: "INTERNAL_SERVER_ERROR",
                message: "Unable to complete login at this time.",
            },
        });
    }
};

export const refreshController = async (req, res) => {
    const rawRefreshToken = req.cookies?.[REFRESH_COOKIE_NAME];

    try {
        const userAgent = req.get("user-agent")?.slice(0, 500) || null;
        const ipAddress = req.ip?.slice(0, 45) || null;

        const { user, accessToken, refreshToken } = await refreshAuthSession({
            rawRefreshToken,
            userAgent,
            ipAddress,
        });

        res.cookie(ACCESS_COOKIE_NAME, accessToken, getAccessCookieOptions());
        res.cookie(REFRESH_COOKIE_NAME, refreshToken, getRefreshCookieOptions());

        return res.status(200).json({
            success: true,
            message: "Session refreshed.",
            data: { user },
        });
    } catch (error) {
        if (error instanceof AuthServiceError) {
            if (error.statusCode === 401 || error.statusCode === 403) {
                res.clearCookie(ACCESS_COOKIE_NAME, { path: "/" });
                res.clearCookie(REFRESH_COOKIE_NAME, { path: "/api/v1/auth" });
            }
            return res.status(error.statusCode).json({
                success: false,
                error: {
                    code: error.code,
                    message: error.message,
                },
            });
        }

        console.error("[refresh] Unexpected error:", {
            name: error?.name,
            code: error?.code,
        });

        return res.status(500).json({
            success: false,
            error: {
                code: "INTERNAL_SERVER_ERROR",
                message: "Unable to refresh session at this time.",
            },
        });
    }
};

export const logoutController = async (req, res) => {
    try {
        const rawRefreshToken = req.cookies?.[REFRESH_COOKIE_NAME];
        await logoutUser({ rawRefreshToken });
    } catch (error) {
        console.error("[logout] Unexpected error:", {
            name: error?.name,
            code: error?.code,
        });
    }

    res.clearCookie(ACCESS_COOKIE_NAME, { path: "/" });
    res.clearCookie(REFRESH_COOKIE_NAME, { path: "/api/v1/auth" });

    return res.status(200).json({
        success: true,
        message: "Logged out successfully.",
    });
};

export const meController = (req, res) => {
    return res.status(200).json({
        success: true,
        data: { user: req.user },
    });
};

export const sendOtpController = async (req, res) => {
    const parsed = sendOtpSchema.safeParse(req.body);

    if (!parsed.success) {
        return res.status(400).json({
            success: false,
            error: {
                code: "VALIDATION_ERROR",
                message: "Validation failed",
                details: parsed.error.issues.map((issue) => ({
                    field: issue.path.join(".") || "body",
                    message: issue.message,
                })),
            },
        });
    }

    try {
        const data = await sendPhoneVerificationOtp(parsed.data);

        return res.status(200).json({
            success: true,
            message: "OTP sent to your mobile number.",
            data,
        });
    } catch (error) {
        if (error instanceof AuthServiceError) {
            return res.status(error.statusCode).json({
                success: false,
                error: {
                    code: error.code,
                    message: error.message,
                },
            });
        }

        console.error("[sendOtp] Unexpected error:", {
            name: error?.name,
            code: error?.code,
        });

        return res.status(500).json({
            success: false,
            error: {
                code: "INTERNAL_SERVER_ERROR",
                message: "Unable to send OTP at this time.",
            },
        });
    }
};

export const verifyOtpController = async (req, res) => {
    const parsed = verifyOtpSchema.safeParse(req.body);

    if (!parsed.success) {
        return res.status(400).json({
            success: false,
            error: {
                code: "VALIDATION_ERROR",
                message: "Validation failed",
                details: parsed.error.issues.map((issue) => ({
                    field: issue.path.join(".") || "body",
                    message: issue.message,
                })),
            },
        });
    }

    try {
        const data = await verifyPhoneOtp(parsed.data);

        return res.status(200).json({
            success: true,
            message: "Phone verified successfully. You can now log in.",
            data,
        });
    } catch (error) {
        if (error instanceof AuthServiceError) {
            return res.status(error.statusCode).json({
                success: false,
                error: {
                    code: error.code,
                    message: error.message,
                },
            });
        }

        console.error("[verifyOtp] Unexpected error:", {
            name: error?.name,
            code: error?.code,
        });

        return res.status(500).json({
            success: false,
            error: {
                code: "INTERNAL_SERVER_ERROR",
                message: "Unable to verify OTP at this time.",
            },
        });
    }
};
