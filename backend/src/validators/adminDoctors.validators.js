import { z } from "zod";

const DOCTOR_STATUS_FILTERS = [
    "ALL",
    "DRAFT",
    "PENDING_REVIEW",
    "NEEDS_INFORMATION",
    "APPROVED",
    "REJECTED",
    "SUSPENDED",
];

const SORT_BY_VALUES = [
    "createdAt",
    "updatedAt",
    "fullName",
    "yearsOfExperience",
    "profileStatus",
];

const SORT_ORDER_VALUES = ["asc", "desc"];

export const positiveIntParamSchema = z.coerce
    .number({ error: "ID must be a valid positive integer" })
    .int("ID must be an integer")
    .positive("ID must be a positive integer");

export const listDoctorsQuerySchema = z.object({
    page: z.preprocess(
        (val) => (val === undefined || val === "" ? 1 : val),
        z.coerce.number().int().min(1, "page must be at least 1").max(10000)
    ),
    limit: z.preprocess(
        (val) => (val === undefined || val === "" ? 20 : val),
        z.coerce.number().int().min(1, "limit must be at least 1").max(100, "limit must not exceed 100")
    ),
    search: z.preprocess(
        (val) => (typeof val === "string" ? val.trim() : ""),
        z.string().max(150, "search must not exceed 150 characters")
    ),
    status: z.preprocess(
        (val) => {
            if (val === undefined || val === null || val === "") return "PENDING_REVIEW";
            return typeof val === "string" ? val.trim().toUpperCase() : val;
        },
        z.enum(DOCTOR_STATUS_FILTERS, {
            error: `status must be one of: ${DOCTOR_STATUS_FILTERS.join(", ")}`,
        })
    ),
    specialtyId: z.preprocess(
        (val) => (val === undefined || val === null || val === "" ? null : val),
        z.coerce.number().int().positive("specialtyId must be a positive integer").nullable()
    ),
    sortBy: z.preprocess(
        (val) => (val === undefined || val === null || val === "" ? "createdAt" : val),
        z.enum(SORT_BY_VALUES, {
            error: `sortBy must be one of: ${SORT_BY_VALUES.join(", ")}`,
        })
    ),
    sortOrder: z.preprocess(
        (val) => (typeof val === "string" ? val.trim().toLowerCase() : "desc"),
        z.enum(SORT_ORDER_VALUES, {
            error: "sortOrder must be asc or desc",
        })
    ),
});

export const approveDoctorSchema = z.object({
    reviewNotes: z.preprocess(
        (val) => {
            if (val === undefined || val === null) return null;
            if (typeof val === "string") {
                const trimmed = val.trim();
                return trimmed === "" ? null : trimmed;
            }
            return val;
        },
        z.string().max(1000, "reviewNotes must not exceed 1000 characters").nullable()
    ),
    internalNotes: z.preprocess(
        (val) => {
            if (val === undefined || val === null) return null;
            if (typeof val === "string") {
                const trimmed = val.trim();
                return trimmed === "" ? null : trimmed;
            }
            return val;
        },
        z.string().max(5000, "internalNotes must not exceed 5000 characters").nullable()
    ),
});

export const rejectDoctorSchema = z.object({
    reason: z
        .string({ error: "Rejection reason is required" })
        .trim()
        .min(5, "Rejection reason must be at least 5 characters")
        .max(1000, "Rejection reason must not exceed 1000 characters"),
    internalNotes: z.preprocess(
        (val) => {
            if (val === undefined || val === null) return null;
            if (typeof val === "string") {
                const trimmed = val.trim();
                return trimmed === "" ? null : trimmed;
            }
            return val;
        },
        z.string().max(5000, "internalNotes must not exceed 5000 characters").nullable()
    ),
});
