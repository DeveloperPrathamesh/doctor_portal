import { z } from "zod";

const GENDER_VALUES = ["MALE", "FEMALE", "OTHER", "PREFER_NOT_TO_SAY"];
const BLOOD_GROUP_VALUES = [
    "A_POSITIVE",
    "A_NEGATIVE",
    "B_POSITIVE",
    "B_NEGATIVE",
    "AB_POSITIVE",
    "AB_NEGATIVE",
    "O_POSITIVE",
    "O_NEGATIVE",
];

/**
 * Validates and normalizes phone numbers to strict E.164 format.
 * - Accepts Indian mobile formats: +919876543210, 919876543210, 09876543210, 9876543210
 *   (with optional spaces, hyphens, or parentheses) -> normalizes to +91XXXXXXXXXX
 * - Accepts valid international E.164 numbers: +[1-9][0-9]{7,14}
 * - Rejects malformed strings, invalid lengths, and invalid Indian starting digits.
 */
export const normalizePhoneNumber = (raw) => {
    if (typeof raw !== "string") {
        return null;
    }

    const trimmed = raw.trim();
    if (!trimmed || !/^[\d+\s\-()]+$/.test(trimmed)) {
        return null;
    }

    // Check for misplaced '+' (only allowed once at the very start)
    if (trimmed.indexOf("+", 1) !== -1) {
        return null;
    }

    const hasPlus = trimmed.startsWith("+");
    const digitsOnly = trimmed.replace(/[^\d]/g, "");

    // Indian mobile normalization
    if (!hasPlus && digitsOnly.length === 10 && /^[6-9]\d{9}$/.test(digitsOnly)) {
        return `+91${digitsOnly}`;
    }
    if (!hasPlus && digitsOnly.length === 11 && /^0[6-9]\d{9}$/.test(digitsOnly)) {
        return `+91${digitsOnly.slice(1)}`;
    }
    if (digitsOnly.length === 12 && /^91[6-9]\d{9}$/.test(digitsOnly)) {
        return `+${digitsOnly}`;
    }

    // Strict international E.164 (must explicitly include leading '+')
    if (hasPlus && /^[1-9]\d{7,14}$/.test(digitsOnly)) {
        // Reject invalid +91 lengths or non-mobile Indian numbers
        if (digitsOnly.startsWith("91")) {
            return /^91[6-9]\d{9}$/.test(digitsOnly) ? `+${digitsOnly}` : null;
        }
        return `+${digitsOnly}`;
    }

    return null;
};

const isValidCalendarDate = (dateStr) => {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) {
        return false;
    }

    const [year, month, day] = dateStr.split("-").map(Number);
    if (year < 1900 || month < 1 || month > 12 || day < 1 || day > 31) {
        return false;
    }

    const parsed = new Date(Date.UTC(year, month - 1, day));
    if (
        parsed.getUTCFullYear() !== year ||
        parsed.getUTCMonth() !== month - 1 ||
        parsed.getUTCDate() !== day
    ) {
        return false;
    }

    // Reject future dates
    const today = new Date();
    const todayUtc = Date.UTC(
        today.getUTCFullYear(),
        today.getUTCMonth(),
        today.getUTCDate()
    );
    return parsed.getTime() <= todayUtc;
};

const optionalNullableTrimmedString = (maxLength) =>
    z.preprocess(
        (val) => {
            if (val === undefined || val === null) return null;
            if (typeof val === "string") {
                const trimmed = val.trim();
                return trimmed === "" ? null : trimmed;
            }
            return val;
        },
        z.string().max(maxLength).nullable()
    );

const phoneFieldSchema = (fieldLabel) =>
    z
        .string({
            error: `${fieldLabel} is required and must be a string`,
        })
        .transform((val, ctx) => {
            const normalized = normalizePhoneNumber(val);
            if (!normalized) {
                ctx.addIssue({
                    code: "custom",
                    message: `Invalid ${fieldLabel}. Provide a valid Indian mobile number or E.164 format (e.g. +919876543210).`,
                });
                return z.NEVER;
            }
            return normalized;
        });

export const registerPatientSchema = z.object({
    fullName: z
        .string({ error: "Full name is required" })
        .trim()
        .min(1, "Full name cannot be blank")
        .max(150, "Full name must not exceed 150 characters"),

    phoneNumber: phoneFieldSchema("phone number"),

    email: z.preprocess(
        (val) => {
            if (val === undefined || val === null) return null;
            if (typeof val === "string") {
                const normalized = val.trim().toLowerCase();
                return normalized === "" ? null : normalized;
            }
            return val;
        },
        z
            .email("Invalid email address")
            .max(254, "Email must not exceed 254 characters")
            .nullable()
    ),

    password: z
        .string({ error: "Password is required" })
        .min(8, "Password must be at least 8 characters long")
        .max(72, "Password must not exceed 72 characters")
        .regex(/[A-Z]/, "Password must contain at least one uppercase letter")
        .regex(/[a-z]/, "Password must contain at least one lowercase letter")
        .regex(/\d/, "Password must contain at least one number")
        .regex(/[^A-Za-z0-9]/, "Password must contain at least one special character"),

    dateOfBirth: z.preprocess(
        (val) => {
            if (val === undefined || val === null) return null;
            if (typeof val === "string") {
                const trimmed = val.trim();
                return trimmed === "" ? null : trimmed;
            }
            return val;
        },
        z
            .string()
            .refine(isValidCalendarDate, {
                message: "dateOfBirth must be a valid past calendar date in YYYY-MM-DD format",
            })
            .nullable()
    ),

    gender: z.preprocess(
        (val) => {
            if (val === undefined || val === null) return null;
            if (typeof val === "string") {
                const trimmed = val.trim().toUpperCase();
                return trimmed === "" ? null : trimmed;
            }
            return val;
        },
        z.enum(GENDER_VALUES, {
            error: `gender must be one of: ${GENDER_VALUES.join(", ")}`,
        }).nullable()
    ),

    bloodGroup: z.preprocess(
        (val) => {
            if (val === undefined || val === null) return null;
            if (typeof val === "string") {
                const trimmed = val.trim().toUpperCase();
                return trimmed === "" ? null : trimmed;
            }
            return val;
        },
        z.enum(BLOOD_GROUP_VALUES, {
            error: `bloodGroup must be one of: ${BLOOD_GROUP_VALUES.join(", ")}`,
        }).nullable()
    ),

    emergencyContactName: optionalNullableTrimmedString(150),

    emergencyContactPhone: z.preprocess(
        (val) => {
            if (val === undefined || val === null) return null;
            if (typeof val === "string") {
                const trimmed = val.trim();
                return trimmed === "" ? null : trimmed;
            }
            return val;
        },
        z
            .string()
            .transform((val, ctx) => {
                const normalized = normalizePhoneNumber(val);
                if (!normalized) {
                    ctx.addIssue({
                        code: "custom",
                        message: "Invalid emergencyContactPhone. Provide a valid Indian mobile number or E.164 format.",
                    });
                    return z.NEVER;
                }
                return normalized;
            })
            .nullable()
    ),
});

const requiredTrimmedString = (fieldLabel, maxLength) =>
    z
        .string({ error: `${fieldLabel} is required` })
        .trim()
        .min(1, `${fieldLabel} cannot be blank`)
        .max(maxLength, `${fieldLabel} must not exceed ${maxLength} characters`);

export const registerDoctorSchema = z.object({
    fullName: requiredTrimmedString("Full name", 150),

    phoneNumber: phoneFieldSchema("phone number"),

    email: z.preprocess(
        (val) => {
            if (val === undefined || val === null) return null;
            if (typeof val === "string") {
                const normalized = val.trim().toLowerCase();
                return normalized === "" ? null : normalized;
            }
            return val;
        },
        z
            .email("Invalid email address")
            .max(254, "Email must not exceed 254 characters")
            .nullable()
    ),

    password: z
        .string({ error: "Password is required" })
        .min(8, "Password must be at least 8 characters long")
        .max(72, "Password must not exceed 72 characters")
        .regex(/[A-Z]/, "Password must contain at least one uppercase letter")
        .regex(/[a-z]/, "Password must contain at least one lowercase letter")
        .regex(/\d/, "Password must contain at least one number")
        .regex(/[^A-Za-z0-9]/, "Password must contain at least one special character"),

    medicalRegistrationNumber: z
        .string({ error: "Medical registration number is required" })
        .trim()
        .min(4, "Medical registration number must be at least 4 characters long")
        .max(80, "Medical registration number must not exceed 80 characters")
        .regex(
            /^[A-Za-z0-9][A-Za-z0-9\s/.\-]*$/,
            "Medical registration number may only contain letters, numbers, spaces, '/', '-', or '.'"
        )
        .regex(
            /\d/,
            "Medical registration number must include at least one digit (e.g. KMC-48291 or MMC/2018/1234)"
        ),

    registrationCouncil: requiredTrimmedString("registrationCouncil", 150),

    registrationState: requiredTrimmedString("registrationState", 100),

    professionalTitle: optionalNullableTrimmedString(80),

    yearsOfExperience: z.preprocess(
        (val) => {
            if (val === undefined || val === null || val === "") return 0;
            return val;
        },
        z.coerce
            .number({ error: "yearsOfExperience must be a valid integer" })
            .int("yearsOfExperience must be a whole number")
            .min(0, "yearsOfExperience must be between 0 and 80")
            .max(80, "yearsOfExperience must be between 0 and 80")
    ),

    biography: optionalNullableTrimmedString(5000),
});

export const loginSchema = z.object({
    identifier: z
        .string({ error: "Email or phone number is required" })
        .trim()
        .min(1, "Email or phone number cannot be blank")
        .transform((val, ctx) => {
            if (val.includes("@")) {
                const emailParsed = z.email().max(254).safeParse(val.toLowerCase());
                if (!emailParsed.success) {
                    ctx.addIssue({
                        code: "custom",
                        message: "Invalid email address or phone number.",
                    });
                    return z.NEVER;
                }
                return { type: "email", value: emailParsed.data };
            }

            const normalizedPhone = normalizePhoneNumber(val);
            if (!normalizedPhone) {
                ctx.addIssue({
                    code: "custom",
                    message: "Invalid email address or phone number.",
                });
                return z.NEVER;
            }
            return { type: "phone", value: normalizedPhone };
        }),

    password: z
        .string({ error: "Password is required" })
        .min(1, "Password cannot be blank")
        .max(72, "Password must not exceed 72 characters"),
});

export const sendOtpSchema = z.object({
    phoneNumber: phoneFieldSchema("phone number"),
});

export const verifyOtpSchema = z.object({
    phoneNumber: phoneFieldSchema("phone number"),
    otp: z
        .string({ error: "OTP is required" })
        .trim()
        .regex(/^\d{6}$/, "OTP must be a 6-digit number"),
});
