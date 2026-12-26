import { z } from "zod";
import { normalizePhoneNumber } from "./auth.validators.js";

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

const isValidPastCalendarDate = (dateStr) => {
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

    const today = new Date();
    const todayUtc = Date.UTC(
        today.getUTCFullYear(),
        today.getUTCMonth(),
        today.getUTCDate()
    );
    return parsed.getTime() <= todayUtc;
};

const nullableTrimmedString = (maxLength) =>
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

export const updatePatientProfileSchema = z.object({
    fullName: z
        .string({ error: "Full name is required" })
        .trim()
        .min(1, "Full name cannot be blank")
        .max(150, "Full name must not exceed 150 characters"),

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
            .refine(isValidPastCalendarDate, {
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
        z
            .enum(GENDER_VALUES, {
                error: `gender must be one of: ${GENDER_VALUES.join(", ")}`,
            })
            .nullable()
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
        z
            .enum(BLOOD_GROUP_VALUES, {
                error: `bloodGroup must be one of: ${BLOOD_GROUP_VALUES.join(", ")}`,
            })
            .nullable()
    ),

    emergencyContactName: nullableTrimmedString(150),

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
                        message:
                            "Invalid emergencyContactPhone. Provide a valid Indian mobile number or E.164 format.",
                    });
                    return z.NEVER;
                }
                return normalized;
            })
            .nullable()
    ),
});
