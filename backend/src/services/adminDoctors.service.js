import pool from "../config/database.js";
import {
    listDoctorApplications,
    findDoctorApplicationById,
    findDoctorApplicationForUpdate,
    findDoctorSpecialties,
    findDoctorQualifications,
    findDoctorDocumentsMeta,
    findDoctorDocumentByIdAndDoctor,
    findDoctorVerificationHistory,
    updateDoctorVerificationStatus,
    insertDoctorVerificationHistory,
} from "../repositories/adminDoctors.repository.js";
import { openPrivateDocumentStream } from "./storage.service.js";

export class AdminDoctorServiceError extends Error {
    constructor(statusCode, code, message) {
        super(message);
        this.name = "AdminDoctorServiceError";
        this.statusCode = statusCode;
        this.code = code;
    }
}

export const getAdminDoctorList = async (filters) => {
    const { total, rows, specialtiesByDoctor } = await listDoctorApplications(pool, filters);

    return {
        items: rows.map((row) => ({
            doctorProfileId: row.doctor_profile_id,
            userId: row.user_id,
            fullName: row.full_name,
            email: row.email,
            phoneNumber: row.phone_number,
            medicalRegistrationNumber: row.medical_registration_number,
            registrationCouncil: row.registration_council,
            registrationState: row.registration_state,
            yearsOfExperience: row.years_of_experience,
            profileStatus: row.profile_status,
            specialties: specialtiesByDoctor.get(row.doctor_profile_id) || [],
            createdAt: row.created_at,
            updatedAt: row.updated_at,
        })),
        pagination: {
            page: filters.page,
            limit: filters.limit,
            total,
            totalPages: total === 0 ? 0 : Math.ceil(total / filters.limit),
        },
    };
};

export const getAdminDoctorDetail = async (doctorProfileId) => {
    const row = await findDoctorApplicationById(pool, doctorProfileId);
    if (!row) {
        throw new AdminDoctorServiceError(
            404,
            "DOCTOR_PROFILE_NOT_FOUND",
            "Doctor profile not found."
        );
    }

    const [specialties, qualifications, verificationDocuments, verificationHistory] =
        await Promise.all([
            findDoctorSpecialties(pool, doctorProfileId),
            findDoctorQualifications(pool, doctorProfileId),
            findDoctorDocumentsMeta(pool, doctorProfileId),
            findDoctorVerificationHistory(pool, doctorProfileId),
        ]);

    return {
        doctorProfileId: row.doctor_profile_id,
        userId: row.user_id,
        account: {
            fullName: row.full_name,
            email: row.email,
            phoneNumber: row.phone_number,
            accountStatus: row.account_status,
            phoneVerifiedAt: row.phone_verified_at,
            createdAt: row.user_created_at,
        },
        profile: {
            professionalTitle: row.professional_title,
            medicalRegistrationNumber: row.medical_registration_number,
            registrationCouncil: row.registration_council,
            registrationState: row.registration_state,
            yearsOfExperience: row.years_of_experience,
            biography: row.biography,
            profileStatus: row.profile_status,
            submittedAt: row.submitted_at,
            submissionVersion: row.submission_version,
            reviewedByUserId: row.reviewed_by_user_id,
            reviewedAt: row.reviewed_at,
            reviewNotes: row.review_notes,
            createdAt: row.created_at,
            updatedAt: row.updated_at,
        },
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
        verificationHistory: verificationHistory.map((h) => ({
            id: h.id,
            fromStatus: h.from_status,
            toStatus: h.to_status,
            actionType: h.action_type,
            actorType: h.actor_type,
            changedByUserId: h.changed_by_user_id,
            changedByName: h.changed_by_name,
            messageToDoctor: h.message_to_doctor,
            internalNotes: h.internal_notes,
            submissionVersion: h.submission_version,
            createdAt: h.created_at,
        })),
    };
};

export const reviewDoctorApplication = async ({
    doctorProfileId,
    adminUserId,
    decision,
    reviewNotes = null,
    internalNotes = null,
}) => {
    const newStatus = decision === "APPROVE" ? "APPROVED" : "REJECTED";
    const actionType = decision === "APPROVE" ? "APPROVED" : "REJECTED";

    const connection = await pool.getConnection();
    try {
        await connection.beginTransaction();

        const locked = await findDoctorApplicationForUpdate(connection, doctorProfileId);
        if (!locked) {
            await connection.rollback();
            throw new AdminDoctorServiceError(
                404,
                "DOCTOR_PROFILE_NOT_FOUND",
                "Doctor profile not found."
            );
        }

        if (locked.profile_status !== "PENDING_REVIEW") {
            await connection.rollback();
            throw new AdminDoctorServiceError(
                409,
                "INVALID_STATUS_TRANSITION",
                `Cannot ${decision === "APPROVE" ? "approve" : "reject"} a doctor profile with status '${locked.profile_status}'. Only 'PENDING_REVIEW' applications can be reviewed.`
            );
        }

        await updateDoctorVerificationStatus(connection, {
            doctorProfileId,
            newStatus,
            adminUserId,
            reviewNotes,
        });

        const historyId = await insertDoctorVerificationHistory(connection, {
            doctorProfileId,
            fromStatus: locked.profile_status,
            toStatus: newStatus,
            actionType,
            adminUserId,
            messageToDoctor: reviewNotes,
            internalNotes,
            submissionVersion: locked.submission_version,
        });

        await connection.commit();

        return {
            doctorProfileId,
            fromStatus: locked.profile_status,
            profileStatus: newStatus,
            reviewedByUserId: adminUserId,
            reviewNotes,
            historyId,
        };
    } catch (error) {
        if (!(error instanceof AdminDoctorServiceError)) {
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

export const getDoctorDocumentForReview = async ({ doctorProfileId, documentId }) => {
    const doc = await findDoctorDocumentByIdAndDoctor(pool, doctorProfileId, documentId);
    if (!doc) {
        throw new AdminDoctorServiceError(
            404,
            "DOCUMENT_NOT_FOUND",
            "Verification document not found for this doctor."
        );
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
            throw new AdminDoctorServiceError(
                404,
                "DOCUMENT_FILE_MISSING",
                "Verification document file not found in private storage."
            );
        }
        throw err;
    }
};
