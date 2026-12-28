import { z } from "zod";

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

const currentYear = new Date().getUTCFullYear();

const specialtyItemSchema = z.object({
    specialtyId: z.coerce
        .number({ error: "specialtyId must be a valid integer" })
        .int("specialtyId must be an integer")
        .positive("specialtyId must be a positive integer"),
    isPrimary: z.boolean().optional().default(false),
});

const qualificationItemSchema = z.object({
    qualificationName: z
        .string({ error: "qualificationName is required" })
        .trim()
        .min(1, "qualificationName cannot be blank")
        .max(150, "qualificationName must not exceed 150 characters"),
    institutionName: z
        .string({ error: "institutionName is required" })
        .trim()
        .min(1, "institutionName cannot be blank")
        .max(200, "institutionName must not exceed 200 characters"),
    universityName: nullableTrimmedString(200),
    graduationYear: z.preprocess(
        (val) => {
            if (val === undefined || val === null || val === "") return null;
            return val;
        },
        z.coerce
            .number({ error: "graduationYear must be a valid year" })
            .int("graduationYear must be a whole number")
            .min(1950, "graduationYear must be 1950 or later")
            .max(currentYear, `graduationYear cannot be in the future (max ${currentYear})`)
            .nullable()
    ),
    country: nullableTrimmedString(100),
    displayOrder: z.preprocess(
        (val) => (val === undefined || val === null || val === "" ? undefined : val),
        z.coerce
            .number({ error: "displayOrder must be an integer" })
            .int("displayOrder must be an integer")
            .min(0, "displayOrder must be 0 or greater")
            .max(1000, "displayOrder must not exceed 1000")
            .optional()
    ),
});

export const updateDoctorProfileSchema = z.object({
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

    professionalTitle: nullableTrimmedString(80),

    yearsOfExperience: z.coerce
        .number({ error: "yearsOfExperience must be a valid integer" })
        .int("yearsOfExperience must be a whole number")
        .min(0, "yearsOfExperience must be between 0 and 80")
        .max(80, "yearsOfExperience must be between 0 and 80"),

    biography: nullableTrimmedString(5000),

    specialties: z
        .array(specialtyItemSchema)
        .max(20, "A doctor can select at most 20 specialties")
        .superRefine((items, ctx) => {
            const seen = new Set();
            let primaryCount = 0;

            items.forEach((item, index) => {
                if (seen.has(item.specialtyId)) {
                    ctx.addIssue({
                        code: "custom",
                        path: [index, "specialtyId"],
                        message: `Duplicate specialtyId: ${item.specialtyId}`,
                    });
                }
                seen.add(item.specialtyId);
                if (item.isPrimary) {
                    primaryCount += 1;
                }
            });

            if (primaryCount > 1) {
                ctx.addIssue({
                    code: "custom",
                    message: "Only one specialty can be marked as primary.",
                });
            }
        })
        .optional(),

    qualifications: z
        .array(qualificationItemSchema)
        .max(30, "A doctor can list at most 30 qualifications")
        .optional(),
});

export const DOCTOR_DOCUMENT_TYPES = [
    "MEDICAL_REGISTRATION_CERTIFICATE",
    "DEGREE_CERTIFICATE",
    "ADDITIONAL_QUALIFICATION",
    "IDENTITY_VERIFICATION",
];

export const uploadDoctorDocumentSchema = z.object({
    documentType: z.preprocess(
        (val) => (typeof val === "string" ? val.trim().toUpperCase() : val),
        z.enum(DOCTOR_DOCUMENT_TYPES, {
            error: `documentType must be one of: ${DOCTOR_DOCUMENT_TYPES.join(", ")}`,
        })
    ),
    documentLabel: nullableTrimmedString(150),
});

export const documentIdParamSchema = z.coerce
    .number({ error: "Document ID must be a valid positive integer" })
    .int("Document ID must be an integer")
    .positive("Document ID must be a positive integer");
