import pool from "../config/database.js";
import {
    findDistinctRegistrationOptions,
    findAllActiveSpecialties,
    findDoctorProfileByUserId,
    findDoctorProfileForUpdate,
    findDoctorSubmissionContextForUpdate,
    countActiveDoctorSpecialties,
    countDoctorQualifications,
    findDoctorDocumentTypes,
    markDoctorProfileSubmitted,
    insertDoctorSubmissionHistory,
    findMyDoctorVerificationHistory,
    findDoctorSpecialties,
    findDoctorQualifications,
    findDoctorVerificationDocumentsMeta,
    findDoctorDocumentStorageByIdAndDoctor,
    insertDoctorVerificationDocument,
    findActiveSpecialtyIds,
    updateDoctorUserFields,
    updateDoctorProfileFields,
    replaceDoctorSpecialties,
    replaceDoctorQualifications,
} from "../repositories/doctors.repository.js";
import {
    validateUploadedFile,
    savePrivateDocument,
    deletePrivateDocument,
    openPrivateDocumentStream,
} from "./storage.service.js";

export class DoctorServiceError extends Error {
    constructor(statusCode, code, message, details = null) {
        super(message);
        this.name = "DoctorServiceError";
        this.statusCode = statusCode;
        this.code = code;
        this.details = details;
    }
}

const EDIT_LOCK_MESSAGES = {
    PENDING_REVIEW: {
        code: "PROFILE_LOCKED_FOR_REVIEW",
        message: "Your profile is currently under review and cannot be edited until the review is complete.",
    },
    APPROVED: {
        code: "PROFILE_VERIFIED_LOCKED",
        message: "Verified profiles cannot be edited directly. A controlled update workflow is required.",
    },
    REJECTED: {
        code: "PROFILE_REJECTED_READ_ONLY",
        message: "Rejected profiles are currently read-only until the resubmission workflow is enabled.",
    },
    NEEDS_INFORMATION: {
        code: "PROFILE_NEEDS_INFO_READ_ONLY",
        message: "Profiles awaiting additional information are currently read-only until the resubmission workflow is enabled.",
    },
    SUSPENDED: {
        code: "PROFILE_SUSPENDED",
        message: "Suspended profiles cannot be edited.",
    },
};

const computeProfileCompletion = (row, specialties, qualifications, verificationDocuments) => {
    const checks = [
        { key: "fullName", label: "Full name", done: Boolean(row.full_name?.trim()) },
        { key: "email", label: "Email address", done: Boolean(row.email?.trim()) },
        { key: "professionalTitle", label: "Professional title", done: Boolean(row.professional_title?.trim()) },
        { key: "biography", label: "Biography", done: Boolean(row.biography?.trim()) },
        { key: "registration", label: "Medical registration", done: Boolean(row.medical_registration_number?.trim() && row.registration_council?.trim() && row.registration_state?.trim()) },
        { key: "specialties", label: "At least one specialty", done: specialties.length > 0 },
        { key: "qualifications", label: "At least one qualification", done: qualifications.length > 0 },
        { key: "verificationDocuments", label: "Verification documents", done: verificationDocuments.length > 0 },
    ];
    const completed = checks.filter((c) => c.done).length;
    const missing = checks.filter((c) => !c.done).map((c) => ({ key: c.key, label: c.label }));
    return {
        percent: Math.round((completed / checks.length) * 100),
        completed,
        total: checks.length,
        missing,
        isEditable: row.profile_status === "DRAFT",
    };
};

const formatDoctorProfile = (row, specialties, qualifications, verificationDocuments) => ({
    userId: row.user_id,
    fullName: row.full_name,
    email: row.email,
    phoneNumber: row.phone_number,
    accountStatus: row.account_status,
    phoneVerifiedAt: row.phone_verified_at,
    doctorProfileId: row.doctor_profile_id,
    professionalTitle: row.professional_title,
    medicalRegistrationNumber: row.medical_registration_number,
    registrationCouncil: row.registration_council,
    registrationState: row.registration_state,
    yearsOfExperience: row.years_of_experience,
    biography: row.biography,
    profileStatus: row.profile_status,
    submittedAt: row.submitted_at,
    submissionVersion: row.submission_version,
    reviewedAt: row.reviewed_at,
    reviewNotes: row.review_notes,
    specialties: specialties.map((s) => ({
        id: s.id,
        specialtyCode: s.specialty_code,
        specialtyName: s.specialty_name,
        isPrimary: Boolean(s.is_primary),
    })),
    qualifications: qualifications.map((q) => ({
        id: q.id,
        qualificationName: q.qualification_name,
        institutionName: q.institution_name,
        universityName: q.university_name,
        graduationYear: q.graduation_year,
        country: q.country,
        displayOrder: q.display_order,
        createdAt: q.created_at,
        updatedAt: q.updated_at,
    })),
    verificationDocuments: verificationDocuments.map((d) => ({
        id: d.id,
        documentType: d.document_type,
        documentLabel: d.document_label,
        originalFileName: d.original_file_name,
        mimeType: d.mime_type,
        fileSizeBytes: d.file_size_bytes,
        verificationStatus: d.verification_status,
        uploadedAt: d.uploaded_at,
        reviewedAt: d.reviewed_at,
        reviewNotes: d.review_notes,
    })),
    profileCompletion: computeProfileCompletion(row, specialties, qualifications, verificationDocuments),
});

const fetchFullDoctorProfile = async (connection, userId) => {
    const row = await findDoctorProfileByUserId(connection, userId);
    if (!row || !row.doctor_profile_id) {
        return null;
    }

    const [specialties, qualifications, verificationDocuments] = await Promise.all([
        findDoctorSpecialties(connection, row.doctor_profile_id),
        findDoctorQualifications(connection, row.doctor_profile_id),
        findDoctorVerificationDocumentsMeta(connection, row.doctor_profile_id),
    ]);

    return formatDoctorProfile(row, specialties, qualifications, verificationDocuments);
};

const DEFAULT_REGISTRATION_STATES = [
    "Andhra Pradesh",
    "Assam",
    "Bihar",
    "Chandigarh",
    "Chhattisgarh",
    "Delhi",
    "Goa",
    "Gujarat",
    "Haryana",
    "Himachal Pradesh",
    "Jammu and Kashmir",
    "Jharkhand",
    "Karnataka",
    "Kerala",
    "Madhya Pradesh",
    "Maharashtra",
    "Odisha",
    "Punjab",
    "Rajasthan",
    "Tamil Nadu",
    "Telangana",
    "Uttar Pradesh",
    "Uttarakhand",
    "West Bengal",
];

const DEFAULT_REGISTRATION_COUNCILS = [
    "National Medical Commission (NMC)",
    "Andhra Pradesh Medical Council",
    "Assam Council of Medical Registration",
    "Bihar Council of Medical Registration",
    "Delhi Medical Council",
    "Goa Medical Council",
    "Gujarat Medical Council",
    "Haryana Medical Council",
    "Karnataka Medical Council",
    "Kerala State Medical Councils",
    "Madhya Pradesh Medical Council",
    "Maharashtra Medical Council",
    "Odisha Council of Medical Registration",
    "Punjab Medical Council",
    "Rajasthan Medical Council",
    "Tamil Nadu Medical Council",
    "Telangana State Medical Council",
    "Uttar Pradesh Medical Council",
    "West Bengal Medical Council",
];

const mergeUniqueSorted = (defaults, fromDb) => {
    const map = new Map();
    for (const item of [...defaults, ...fromDb]) {
        const trimmed = String(item || "").trim();
        if (!trimmed) continue;
        const key = trimmed.toLowerCase();
        if (!map.has(key)) {
            map.set(key, trimmed);
        }
    }
    return Array.from(map.values()).sort((a, b) => a.localeCompare(b));
};

export const getDoctorRegistrationOptions = async () => {
    const { states, councils } = await findDistinctRegistrationOptions(pool);
    return {
        states: mergeUniqueSorted(DEFAULT_REGISTRATION_STATES, states),
        councils: mergeUniqueSorted(DEFAULT_REGISTRATION_COUNCILS, councils),
    };
};

export const getActiveSpecialties = async () => {
    const rows = await findAllActiveSpecialties(pool);
    return rows.map((row) => ({
        id: row.id,
        specialtyCode: row.specialty_code,
        specialtyName: row.specialty_name,
    }));
};

export const getMyDoctorProfile = async (userId) => {
    const profile = await fetchFullDoctorProfile(pool, userId);
    if (!profile) {
        throw new DoctorServiceError(
            404,
            "DOCTOR_PROFILE_NOT_FOUND",
            "Doctor profile not found for this account."
        );
    }
    return profile;
};

export const updateMyDoctorProfile = async (userId, payload) => {
    const connection = await pool.getConnection();
    try {
        await connection.beginTransaction();

        const lockedProfile = await findDoctorProfileForUpdate(connection, userId);
        if (!lockedProfile) {
            await connection.rollback();
            throw new DoctorServiceError(
                404,
                "DOCTOR_PROFILE_NOT_FOUND",
                "Doctor profile not found for this account."
            );
        }

        if (lockedProfile.profile_status !== "DRAFT") {
            const lockInfo = EDIT_LOCK_MESSAGES[lockedProfile.profile_status] || {
                code: "PROFILE_EDIT_NOT_ALLOWED",
                message: `Profile cannot be edited while in '${lockedProfile.profile_status}' status.`,
            };
            await connection.rollback();
            throw new DoctorServiceError(409, lockInfo.code, lockInfo.message);
        }

        const existing = { doctor_profile_id: lockedProfile.id };

        if (payload.specialties !== undefined && payload.specialties.length > 0) {
            const requestedIds = payload.specialties.map((s) => s.specialtyId);
            const validIds = await findActiveSpecialtyIds(connection, requestedIds);
            const validSet = new Set(validIds);
            const invalidIds = requestedIds.filter((id) => !validSet.has(id));

            if (invalidIds.length > 0) {
                await connection.rollback();
                throw new DoctorServiceError(
                    400,
                    "INVALID_SPECIALTY",
                    `One or more specialties are invalid or inactive: ${invalidIds.join(", ")}`
                );
            }
        }

        await updateDoctorUserFields(connection, {
            userId,
            fullName: payload.fullName,
            email: payload.email,
        });

        await updateDoctorProfileFields(connection, {
            doctorProfileId: existing.doctor_profile_id,
            professionalTitle: payload.professionalTitle,
            yearsOfExperience: payload.yearsOfExperience,
            biography: payload.biography,
        });

        if (payload.specialties !== undefined) {
            await replaceDoctorSpecialties(
                connection,
                existing.doctor_profile_id,
                payload.specialties
            );
        }

        if (payload.qualifications !== undefined) {
            await replaceDoctorQualifications(
                connection,
                existing.doctor_profile_id,
                payload.qualifications
            );
        }

        const updated = await fetchFullDoctorProfile(connection, userId);

        await connection.commit();

        return updated;
    } catch (error) {
        if (!(error instanceof DoctorServiceError)) {
            try {
                await connection.rollback();
            } catch {
                // Ignore rollback errors
            }
        }

        if (error instanceof DoctorServiceError) {
            throw error;
        }

        if (error?.code === "ER_DUP_ENTRY" || error?.errno === 1062) {
            const msg = error?.sqlMessage || error?.message || "";
            if (msg.includes("uq_users_email")) {
                throw new DoctorServiceError(
                    409,
                    "EMAIL_ALREADY_EXISTS",
                    "An account with this email address already exists."
                );
            }
            if (msg.includes("uq_doctor_specialty")) {
                throw new DoctorServiceError(
                    400,
                    "DUPLICATE_SPECIALTY",
                    "Duplicate specialties are not allowed."
                );
            }
            throw new DoctorServiceError(
                409,
                "DUPLICATE_ENTRY",
                "Provided profile details conflict with an existing record."
            );
        }

        if (error?.code === "ER_CHECK_CONSTRAINT_VIOLATED" || error?.errno === 3819) {
            throw new DoctorServiceError(
                400,
                "VALIDATION_ERROR",
                "Provided profile details do not satisfy validation rules."
            );
        }

        throw error;
    } finally {
        connection.release();
    }
};

const formatDocumentMeta = (d) => ({
    id: d.id,
    documentType: d.document_type,
    documentLabel: d.document_label,
    originalFileName: d.original_file_name,
    mimeType: d.mime_type,
    fileSizeBytes: d.file_size_bytes,
    verificationStatus: d.verification_status,
    uploadedAt: d.uploaded_at,
    reviewedAt: d.reviewed_at,
    reviewNotes: d.review_notes,
});

export const getMyDoctorDocuments = async (userId) => {
    const profile = await findDoctorProfileByUserId(pool, userId);
    if (!profile || !profile.doctor_profile_id) {
        throw new DoctorServiceError(
            404,
            "DOCTOR_PROFILE_NOT_FOUND",
            "Doctor profile not found for this account."
        );
    }

    const rows = await findDoctorVerificationDocumentsMeta(pool, profile.doctor_profile_id);
    return rows.map(formatDocumentMeta);
};

export const uploadMyDoctorDocument = async ({ userId, file, documentType, documentLabel }) => {
    const validation = validateUploadedFile(file);
    if (!validation.ok) {
        throw new DoctorServiceError(400, validation.code, validation.message);
    }

    const connection = await pool.getConnection();
    let savedStorageKey = null;

    try {
        await connection.beginTransaction();

        const lockedProfile = await findDoctorProfileForUpdate(connection, userId);
        if (!lockedProfile) {
            await connection.rollback();
            throw new DoctorServiceError(
                404,
                "DOCTOR_PROFILE_NOT_FOUND",
                "Doctor profile not found for this account."
            );
        }

        if (lockedProfile.profile_status !== "DRAFT") {
            const lockInfo = EDIT_LOCK_MESSAGES[lockedProfile.profile_status] || {
                code: "UPLOAD_NOT_ALLOWED",
                message: `Documents cannot be uploaded while profile is in '${lockedProfile.profile_status}' status.`,
            };
            await connection.rollback();
            throw new DoctorServiceError(409, lockInfo.code, lockInfo.message);
        }

        const saved = await savePrivateDocument(file.buffer, validation.extension);
        savedStorageKey = saved.storageKey;

        const documentId = await insertDoctorVerificationDocument(connection, {
            doctorProfileId: lockedProfile.id,
            documentType,
            documentLabel,
            storageProvider: "PRIVATE_LOCAL",
            storageKey: saved.storageKey,
            originalFileName: validation.safeOriginalName,
            mimeType: validation.mimeType,
            fileSizeBytes: saved.fileSizeBytes,
            checksumSha256: saved.checksumSha256,
            uploadedByUserId: userId,
        });

        await connection.commit();

        return {
            id: documentId,
            documentType,
            documentLabel,
            originalFileName: validation.safeOriginalName,
            mimeType: validation.mimeType,
            fileSizeBytes: saved.fileSizeBytes,
            verificationStatus: "PENDING",
        };
    } catch (error) {
        if (!(error instanceof DoctorServiceError)) {
            try {
                await connection.rollback();
            } catch {
                // Ignore rollback errors
            }
        }
        // Clean up orphaned file if DB insert failed
        if (savedStorageKey) {
            await deletePrivateDocument(savedStorageKey);
        }
        throw error;
    } finally {
        connection.release();
    }
};

export const getMyDoctorDocumentDownload = async ({ userId, documentId }) => {
    const profile = await findDoctorProfileByUserId(pool, userId);
    if (!profile || !profile.doctor_profile_id) {
        throw new DoctorServiceError(
            404,
            "DOCTOR_PROFILE_NOT_FOUND",
            "Doctor profile not found for this account."
        );
    }

    const doc = await findDoctorDocumentStorageByIdAndDoctor(
        pool,
        profile.doctor_profile_id,
        documentId
    );
    if (!doc) {
        throw new DoctorServiceError(404, "DOCUMENT_NOT_FOUND", "Document not found.");
    }

    try {
        const { stream, size } = await openPrivateDocumentStream(doc.storage_key);
        return {
            stream,
            size,
            mimeType: doc.mime_type,
            originalFileName: doc.original_file_name,
        };
    } catch (err) {
        if (err?.code === "ENOENT") {
            throw new DoctorServiceError(404, "DOCUMENT_FILE_MISSING", "Document file not found.");
        }
        throw err;
    }
};

const REQUIRED_SUBMISSION_DOCUMENTS = [
    { type: "MEDICAL_REGISTRATION_CERTIFICATE", label: "Medical registration certificate" },
    { type: "DEGREE_CERTIFICATE", label: "Degree certificate" },
];

export const submitMyDoctorApplication = async (userId) => {
    const connection = await pool.getConnection();
    try {
        await connection.beginTransaction();

        const ctx = await findDoctorSubmissionContextForUpdate(connection, userId);
        if (!ctx) {
            await connection.rollback();
            throw new DoctorServiceError(
                404,
                "DOCTOR_PROFILE_NOT_FOUND",
                "Doctor profile not found for this account."
            );
        }

        if (ctx.profile_status !== "DRAFT") {
            await connection.rollback();
            throw new DoctorServiceError(
                409,
                "INVALID_STATUS_TRANSITION",
                `Cannot submit an application with status '${ctx.profile_status}'. Only 'DRAFT' profiles can be submitted.`
            );
        }

        const missing = [];
        if (!ctx.full_name?.trim()) {
            missing.push({ field: "fullName", message: "Full name is required." });
        }
        if (!ctx.phone_number?.trim()) {
            missing.push({ field: "phoneNumber", message: "Phone number is required." });
        }
        if (!ctx.medical_registration_number?.trim()) {
            missing.push({
                field: "medicalRegistrationNumber",
                message: "Medical registration number is required.",
            });
        }
        if (!ctx.registration_council?.trim()) {
            missing.push({
                field: "registrationCouncil",
                message: "Registration council is required.",
            });
        }
        if (!ctx.registration_state?.trim()) {
            missing.push({
                field: "registrationState",
                message: "Registration state is required.",
            });
        }

        const [specialtyCount, qualificationCount, uploadedDocTypes] = await Promise.all([
            countActiveDoctorSpecialties(connection, ctx.id),
            countDoctorQualifications(connection, ctx.id),
            findDoctorDocumentTypes(connection, ctx.id),
        ]);

        if (specialtyCount === 0) {
            missing.push({
                field: "specialties",
                message: "At least one active specialty is required before submission.",
            });
        }

        if (qualificationCount === 0) {
            missing.push({
                field: "qualifications",
                message: "At least one qualification is required before submission.",
            });
        }

        const docTypeSet = new Set(uploadedDocTypes);
        for (const reqDoc of REQUIRED_SUBMISSION_DOCUMENTS) {
            if (!docTypeSet.has(reqDoc.type)) {
                missing.push({
                    field: `documents.${reqDoc.type}`,
                    message: `${reqDoc.label} (${reqDoc.type}) is required before submission.`,
                });
            }
        }

        if (missing.length > 0) {
            await connection.rollback();
            throw new DoctorServiceError(
                400,
                "SUBMISSION_INCOMPLETE",
                "Complete all required profile fields and documents before submitting your application.",
                missing
            );
        }

        const newVersion = Number(ctx.submission_version || 0) + 1;
        const updated = await markDoctorProfileSubmitted(connection, {
            doctorProfileId: ctx.id,
            newVersion,
        });

        await insertDoctorSubmissionHistory(connection, {
            doctorProfileId: ctx.id,
            userId,
            submissionVersion: newVersion,
        });

        await connection.commit();

        return {
            doctorProfileId: ctx.id,
            profileStatus: "PENDING_REVIEW",
            submittedAt: updated.submitted_at,
            submissionVersion: updated.submission_version,
        };
    } catch (error) {
        if (!(error instanceof DoctorServiceError)) {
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

export const getMyDoctorApplicationStatus = async (userId) => {
    const row = await findDoctorProfileByUserId(pool, userId);
    if (!row || !row.doctor_profile_id) {
        throw new DoctorServiceError(
            404,
            "DOCTOR_PROFILE_NOT_FOUND",
            "Doctor profile not found for this account."
        );
    }

    const historyRows = await findMyDoctorVerificationHistory(pool, row.doctor_profile_id);

    return {
        doctorProfileId: row.doctor_profile_id,
        profileStatus: row.profile_status,
        submittedAt: row.submitted_at,
        submissionVersion: row.submission_version,
        reviewedAt: row.reviewed_at,
        reviewNotes: row.review_notes,
        history: historyRows.map((h) => ({
            id: h.id,
            fromStatus: h.from_status,
            toStatus: h.to_status,
            actionType: h.action_type,
            actorType: h.actor_type,
            messageToDoctor: h.message_to_doctor,
            submissionVersion: h.submission_version,
            createdAt: h.created_at,
        })),
    };
};
