import bcrypt from "bcrypt";
import crypto from "crypto";
import pool from "../config/database.js";
import {
    findRoleByCode,
    createUser,
    assignUserRole,
    createPatientProfile,
    createDoctorProfile,
    findUserByPhone,
    findUserByEmail,
    findUserRoles,
    findUserPermissions,
    createAuthSession,
    updateLastLoginAt,
    findUserById,
    findSessionByTokenHashForUpdate,
    revokeSession,
    revokeSessionFamily,
    revokeSessionByTokenHash,
    invalidateActiveOtpsByPhone,
    createOtpLog,
    findLatestOtpCreatedAtByPhone,
    findLatestActiveOtpByPhoneForUpdate,
    findRecentVerifiedOtpByPhone,
    attachOtpToUser,
    incrementOtpAttempts,
    markOtpVerified,
    activateUserPhone,
} from "../repositories/auth.repository.js";

const OTP_EXPIRY_MINUTES = 10;
const getOtpResendCooldownMs = () => {
    const seconds = Number(process.env.OTP_RESEND_COOLDOWN_SECONDS);
    return Number.isInteger(seconds) && seconds > 0 ? seconds * 1000 : 60 * 1000;
};
const generateSixDigitOtp = () => crypto.randomInt(100000, 1000000).toString();
const getOtpExpiryDate = () => new Date(Date.now() + OTP_EXPIRY_MINUTES * 60 * 1000);
import {
    signAccessToken,
    generateRefreshToken,
    hashRefreshToken,
    generateTokenFamilyId,
    getRefreshTokenExpiryDate,
} from "../utils/tokens.js";

const BCRYPT_SALT_ROUNDS = 12;
const PATIENT_ROLE_CODE = "PATIENT";
const DOCTOR_ROLE_CODE = "DOCTOR";

export class AuthServiceError extends Error {
    constructor(statusCode, code, message) {
        super(message);
        this.name = "AuthServiceError";
        this.statusCode = statusCode;
        this.code = code;
    }
}

const mapDuplicateKeyError = (error) => {
    const msg = error?.sqlMessage || error?.message || "";
    if (msg.includes("uq_users_phone_number")) {
        return new AuthServiceError(
            409,
            "PHONE_ALREADY_EXISTS",
            "An account with this phone number already exists."
        );
    }
    if (msg.includes("uq_users_email")) {
        return new AuthServiceError(
            409,
            "EMAIL_ALREADY_EXISTS",
            "An account with this email address already exists."
        );
    }
    if (msg.includes("uq_patient_profiles_user")) {
        return new AuthServiceError(
            409,
            "PATIENT_PROFILE_ALREADY_EXISTS",
            "A patient profile already exists for this account."
        );
    }
    if (msg.includes("uq_doctor_profiles_user")) {
        return new AuthServiceError(
            409,
            "DOCTOR_PROFILE_ALREADY_EXISTS",
            "A doctor profile already exists for this account."
        );
    }
    if (msg.includes("uq_doctor_registration")) {
        return new AuthServiceError(
            409,
            "DOCTOR_REGISTRATION_ALREADY_EXISTS",
            "A doctor with this council, state, and medical registration number is already registered."
        );
    }
    return new AuthServiceError(
        409,
        "DUPLICATE_ENTRY",
        "An account with the provided details already exists."
    );
};

export const registerPatient = async (payload) => {
    // Hash password outside the DB transaction to avoid holding connections during CPU work
    const passwordHash = await bcrypt.hash(payload.password, BCRYPT_SALT_ROUNDS);

    const connection = await pool.getConnection();
    try {
        await connection.beginTransaction();

        const patientRole = await findRoleByCode(connection, PATIENT_ROLE_CODE);
        if (!patientRole) {
            throw new AuthServiceError(
                500,
                "ROLE_CONFIGURATION_ERROR",
                "Patient role is not configured on the server."
            );
        }

        const verifiedOtp = await findRecentVerifiedOtpByPhone(connection, {
            phoneNumber: payload.phoneNumber,
            purpose: "PHONE_VERIFICATION",
        });
        const isPhoneVerified = Boolean(verifiedOtp);

        const userId = await createUser(connection, {
            fullName: payload.fullName,
            phoneNumber: payload.phoneNumber,
            email: payload.email,
            passwordHash,
            isPhoneVerified,
        });

        await assignUserRole(connection, {
            userId,
            roleId: patientRole.id,
        });

        const patientProfileId = await createPatientProfile(connection, {
            userId,
            dateOfBirth: payload.dateOfBirth,
            gender: payload.gender,
            bloodGroup: payload.bloodGroup,
            emergencyContactName: payload.emergencyContactName,
            emergencyContactPhone: payload.emergencyContactPhone,
        });

        if (verifiedOtp) {
            await attachOtpToUser(connection, { otpId: verifiedOtp.id, userId });
        } else {
            await createOtpLog(connection, {
                userId,
                phoneNumber: payload.phoneNumber,
                purpose: "PHONE_VERIFICATION",
                otpCode: generateSixDigitOtp(),
                expiresAt: getOtpExpiryDate(),
            });
        }

        await connection.commit();

        return {
            user: {
                id: userId,
                fullName: payload.fullName,
                phoneNumber: payload.phoneNumber,
                email: payload.email,
                accountStatus: isPhoneVerified ? "ACTIVE" : "PENDING_VERIFICATION",
                roles: [PATIENT_ROLE_CODE],
            },
            patientProfile: {
                id: patientProfileId,
            },
            nextStep: isPhoneVerified ? "LOGIN_READY" : "PHONE_VERIFICATION_REQUIRED",
        };
    } catch (error) {
        try {
            await connection.rollback();
        } catch {
            // Ignore rollback errors after a failed transaction state
        }

        if (error instanceof AuthServiceError) { 
            throw error;
        }
        if (error?.code === "ER_DUP_ENTRY" || error?.errno === 1062) {
            throw mapDuplicateKeyError(error);
        }
        if (error?.code === "ER_CHECK_CONSTRAINT_VIOLATED" || error?.errno === 3819) {
            throw new AuthServiceError(
                400,
                "VALIDATION_ERROR",
                "Provided registration details do not satisfy validation rules."
            );
        }

        throw error;
    } finally {
        connection.release();
    }
};

export const registerDoctor = async (payload) => {
    const passwordHash = await bcrypt.hash(payload.password, BCRYPT_SALT_ROUNDS);

    const connection = await pool.getConnection();
    try {
        await connection.beginTransaction();

        const doctorRole = await findRoleByCode(connection, DOCTOR_ROLE_CODE);
        if (!doctorRole) {
            throw new AuthServiceError(
                500,
                "ROLE_CONFIGURATION_ERROR",
                "Doctor role is not configured on the server."
            );
        }

        const verifiedOtp = await findRecentVerifiedOtpByPhone(connection, {
            phoneNumber: payload.phoneNumber,
            purpose: "PHONE_VERIFICATION",
        });
        const isPhoneVerified = Boolean(verifiedOtp);

        const userId = await createUser(connection, {
            fullName: payload.fullName,
            phoneNumber: payload.phoneNumber,
            email: payload.email,
            passwordHash,
            isPhoneVerified,
        });

        await assignUserRole(connection, {
            userId,
            roleId: doctorRole.id,
        });

        const doctorProfileId = await createDoctorProfile(connection, {
            userId,
            professionalTitle: payload.professionalTitle,
            medicalRegistrationNumber: payload.medicalRegistrationNumber,
            registrationCouncil: payload.registrationCouncil,
            registrationState: payload.registrationState,
            yearsOfExperience: payload.yearsOfExperience,
            biography: payload.biography,
        });

        if (verifiedOtp) {
            await attachOtpToUser(connection, { otpId: verifiedOtp.id, userId });
        } else {
            await createOtpLog(connection, {
                userId,
                phoneNumber: payload.phoneNumber,
                purpose: "PHONE_VERIFICATION",
                otpCode: generateSixDigitOtp(),
                expiresAt: getOtpExpiryDate(),
            });
        }

        await connection.commit();

        return {
            user: {
                id: userId,
                fullName: payload.fullName,
                phoneNumber: payload.phoneNumber,
                email: payload.email,
                accountStatus: isPhoneVerified ? "ACTIVE" : "PENDING_VERIFICATION",
                roles: [DOCTOR_ROLE_CODE],
            },
            doctorProfile: {
                id: doctorProfileId,
                profileStatus: "DRAFT",
            },
            nextStep: isPhoneVerified ? "LOGIN_READY" : "PHONE_VERIFICATION_REQUIRED",
        };
    } catch (error) {
        try {
            await connection.rollback();
        } catch {
            // Ignore rollback errors after a failed transaction state
        }

        if (error instanceof AuthServiceError) {
            throw error;
        }
        if (error?.code === "ER_DUP_ENTRY" || error?.errno === 1062) {
            throw mapDuplicateKeyError(error);
        }
        if (error?.code === "ER_CHECK_CONSTRAINT_VIOLATED" || error?.errno === 3819) {
            throw new AuthServiceError(
                400,
                "VALIDATION_ERROR",
                "Provided registration details do not satisfy validation rules."
            );
        }

        throw error;
    } finally {
        connection.release();
    }
};

export const loginUser = async ({ identifier, password, userAgent, ipAddress }) => {
    const user =
        identifier.type === "email"
            ? await findUserByEmail(pool, identifier.value)
            : await findUserByPhone(pool, identifier.value);

    if (!user) {
        throw new AuthServiceError(
            401,
            "INVALID_CREDENTIALS",
            "Invalid email/phone number or password."
        );
    }

    const passwordMatches = await bcrypt.compare(password, user.password_hash);
    if (!passwordMatches) {
        throw new AuthServiceError(
            401,
            "INVALID_CREDENTIALS",
            "Invalid email/phone number or password."
        );
    }

    if (user.account_status === "PENDING_VERIFICATION") {
        throw new AuthServiceError(
            403,
            "ACCOUNT_NOT_VERIFIED",
            "Phone verification is required before logging in."
        );
    }

    if (user.account_status === "SUSPENDED") {
        throw new AuthServiceError(
            403,
            "ACCOUNT_SUSPENDED",
            "Your account has been suspended. Please contact support."
        );
    }

    if (user.account_status === "CLOSED") {
        throw new AuthServiceError(
            403,
            "ACCOUNT_CLOSED",
            "This account has been closed."
        );
    }

    const roles = await findUserRoles(pool, user.id);
    const permissions = await findUserPermissions(pool, user.id);

    const accessToken = signAccessToken({ userId: user.id, roles });
    const refreshToken = generateRefreshToken();
    const refreshTokenHash = hashRefreshToken(refreshToken);
    const tokenFamilyId = generateTokenFamilyId();
    const expiresAt = getRefreshTokenExpiryDate();

    const connection = await pool.getConnection();
    try {
        await connection.beginTransaction();

        await createAuthSession(connection, {
            userId: user.id,
            refreshTokenHash,
            tokenFamilyId,
            userAgent: userAgent || null,
            ipAddress: ipAddress || null,
            expiresAt,
        });

        await updateLastLoginAt(connection, user.id);

        await connection.commit();
    } catch (error) {
        try {
            await connection.rollback();
        } catch {
            // Ignore rollback errors
        }
        throw error;
    } finally {
        connection.release();
    }

    return {
        user: {
            id: user.id,
            fullName: user.full_name,
            phoneNumber: user.phone_number,
            email: user.email,
            accountStatus: user.account_status,
            roles,
            permissions,
        },
        accessToken,
        refreshToken,
    };
};

export const refreshAuthSession = async ({ rawRefreshToken, userAgent, ipAddress }) => {
    if (!rawRefreshToken) {
        throw new AuthServiceError(
            401,
            "MISSING_REFRESH_TOKEN",
            "Refresh token is required."
        );
    }

    const tokenHash = hashRefreshToken(rawRefreshToken);
    const connection = await pool.getConnection();

    try {
        await connection.beginTransaction();

        const session = await findSessionByTokenHashForUpdate(connection, tokenHash);
        if (!session) {
            await connection.rollback();
            throw new AuthServiceError(
                401,
                "INVALID_REFRESH_TOKEN",
                "Invalid refresh token."
            );
        }

        // Reuse detection: an already-revoked token was presented again
        if (session.revoked_at !== null) {
            await revokeSessionFamily(connection, {
                tokenFamilyId: session.token_family_id,
                reason: "REUSE_DETECTED",
            });
            await connection.commit();
            throw new AuthServiceError(
                401,
                "REFRESH_TOKEN_REUSED",
                "Session invalidated due to token reuse. Please log in again."
            );
        }

        if (new Date(session.expires_at).getTime() <= Date.now()) {
            await revokeSession(connection, {
                sessionId: session.id,
                reason: "EXPIRED",
            });
            await connection.commit();
            throw new AuthServiceError(
                401,
                "REFRESH_TOKEN_EXPIRED",
                "Session has expired. Please log in again."
            );
        }

        const user = await findUserById(connection, session.user_id);
        if (!user || user.account_status !== "ACTIVE") {
            await revokeSessionFamily(connection, {
                tokenFamilyId: session.token_family_id,
                reason: "ACCOUNT_NOT_ACTIVE",
            });
            await connection.commit();
            throw new AuthServiceError(
                403,
                "ACCOUNT_NOT_ACTIVE",
                "Account is not active."
            );
        }

        const roles = await findUserRoles(connection, user.id);
        const permissions = await findUserPermissions(connection, user.id);

        const newAccessToken = signAccessToken({ userId: user.id, roles });
        const newRefreshToken = generateRefreshToken();
        const newRefreshTokenHash = hashRefreshToken(newRefreshToken);
        const newExpiresAt = getRefreshTokenExpiryDate();

        const newSessionId = await createAuthSession(connection, {
            userId: user.id,
            refreshTokenHash: newRefreshTokenHash,
            tokenFamilyId: session.token_family_id,
            userAgent: userAgent || null,
            ipAddress: ipAddress || null,
            expiresAt: newExpiresAt,
        });

        await revokeSession(connection, {
            sessionId: session.id,
            reason: "TOKEN_ROTATED",
            replacedBySessionId: newSessionId,
        });

        await connection.commit();

        return {
            user: {
                id: user.id,
                fullName: user.full_name,
                phoneNumber: user.phone_number,
                email: user.email,
                accountStatus: user.account_status,
                roles,
                permissions,
            },
            accessToken: newAccessToken,
            refreshToken: newRefreshToken,
        };
    } catch (error) {
        if (!(error instanceof AuthServiceError)) {
            try {
                await connection.rollback();
            } catch {
                // Ignore rollback errors
            }
        }
        throw error;
    } finally {
        connection.release();
    }
};

export const logoutUser = async ({ rawRefreshToken }) => {
    if (!rawRefreshToken) {
        return;
    }
    const tokenHash = hashRefreshToken(rawRefreshToken);
    await revokeSessionByTokenHash(pool, {
        refreshTokenHash: tokenHash,
        reason: "LOGOUT",
    });
};

export const sendPhoneVerificationOtp = async ({ phoneNumber }) => {
    // Enforce server-side per-phone resend cooldown uniformly before account checks
    const lastCreatedAt = await findLatestOtpCreatedAtByPhone(pool, {
        phoneNumber,
        purpose: "PHONE_VERIFICATION",
    });
    if (lastCreatedAt) {
        const cooldownMs = getOtpResendCooldownMs();
        const elapsedMs = Date.now() - new Date(lastCreatedAt).getTime();
        if (elapsedMs < cooldownMs) {
            const retryAfterSeconds = Math.max(1, Math.ceil((cooldownMs - elapsedMs) / 1000));
            throw new AuthServiceError(
                429,
                "OTP_COOLDOWN_ACTIVE",
                `Please wait ${retryAfterSeconds} second(s) before requesting another OTP.`
            );
        }
    }

    const existingUser = await findUserByPhone(pool, phoneNumber);

    if (existingUser) {
        if (existingUser.account_status === "ACTIVE") {
            throw new AuthServiceError(
                409,
                "PHONE_ALREADY_EXISTS",
                "An account with this phone number already exists. Please log in."
            );
        }
        if (
            existingUser.account_status === "SUSPENDED" ||
            existingUser.account_status === "CLOSED"
        ) {
            throw new AuthServiceError(
                403,
                "ACCOUNT_NOT_ACTIVE",
                "This phone number cannot be used for verification."
            );
        }
    }

    const connection = await pool.getConnection();
    try {
        await connection.beginTransaction();

        await invalidateActiveOtpsByPhone(connection, {
            phoneNumber,
            purpose: "PHONE_VERIFICATION",
        });

        const expiresAt = getOtpExpiryDate();
        await createOtpLog(connection, {
            userId: existingUser ? existingUser.id : null,
            phoneNumber,
            purpose: "PHONE_VERIFICATION",
            otpCode: generateSixDigitOtp(),
            expiresAt,
        });

        await connection.commit();

        return {
            phoneNumber,
            expiresInMinutes: OTP_EXPIRY_MINUTES,
        };
    } catch (error) {
        try {
            await connection.rollback();
        } catch {
            // Ignore rollback errors
        }
        throw error;
    } finally {
        connection.release();
    }
};

export const verifyPhoneOtp = async ({ phoneNumber, otp }) => {
    const existingUser = await findUserByPhone(pool, phoneNumber);

    if (existingUser && existingUser.account_status === "ACTIVE") {
        throw new AuthServiceError(
            409,
            "PHONE_ALREADY_EXISTS",
            "This phone number is already verified. Please log in."
        );
    }

    if (
        existingUser &&
        (existingUser.account_status === "SUSPENDED" ||
            existingUser.account_status === "CLOSED")
    ) {
        throw new AuthServiceError(
            403,
            "ACCOUNT_NOT_ACTIVE",
            "This phone number cannot be verified."
        );
    }

    const connection = await pool.getConnection();
    try {
        await connection.beginTransaction();

        const otpRecord = await findLatestActiveOtpByPhoneForUpdate(connection, {
            phoneNumber,
            purpose: "PHONE_VERIFICATION",
        });

        if (!otpRecord) {
            await connection.rollback();
            throw new AuthServiceError(
                400,
                "OTP_NOT_FOUND",
                "No active OTP found. Please request a new OTP."
            );
        }

        if (new Date(otpRecord.expires_at).getTime() <= Date.now()) {
            await invalidateActiveOtpsByPhone(connection, {
                phoneNumber,
                purpose: "PHONE_VERIFICATION",
            });
            await connection.commit();
            throw new AuthServiceError(
                400,
                "OTP_EXPIRED",
                "This OTP has expired. Please request a new OTP."
            );
        }

        if (otpRecord.attempts >= otpRecord.max_attempts) {
            await invalidateActiveOtpsByPhone(connection, {
                phoneNumber,
                purpose: "PHONE_VERIFICATION",
            });
            await connection.commit();
            throw new AuthServiceError(
                429,
                "OTP_MAX_ATTEMPTS",
                "Too many invalid attempts. Please request a new OTP."
            );
        }

        if (otpRecord.otp_code !== otp) {
            await incrementOtpAttempts(connection, otpRecord.id);
            await connection.commit();
            const remaining = Math.max(0, otpRecord.max_attempts - (otpRecord.attempts + 1));
            throw new AuthServiceError(
                400,
                "INVALID_OTP",
                remaining > 0
                    ? `Invalid OTP. ${remaining} attempt(s) remaining.`
                    : "Invalid OTP. Please request a new OTP."
            );
        }

        await markOtpVerified(connection, otpRecord.id);

        if (existingUser && existingUser.account_status === "PENDING_VERIFICATION") {
            await activateUserPhone(connection, existingUser.id);
        }

        await connection.commit();

        return {
            phoneNumber,
            verified: true,
            accountStatus: existingUser ? "ACTIVE" : null,
        };
    } catch (error) {
        if (!(error instanceof AuthServiceError)) {
            try {
                await connection.rollback();
            } catch {
                // Ignore rollback errors
            }
        }
        throw error;
    } finally {
        connection.release();
    }
};
