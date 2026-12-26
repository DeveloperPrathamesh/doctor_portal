import pool from "../config/database.js";
import {
    findDistinctRegistrationOptions,
    findDoctorProfileByUserId,
    findDoctorSpecialties,
    findDoctorQualifications,
    findDoctorVerificationDocumentsMeta,
    findActiveSpecialtyIds,
    updateDoctorUserFields,
    updateDoctorProfileFields,
    replaceDoctorSpecialties,
    replaceDoctorQualifications,
} from "../repositories/doctors.repository.js";

export class DoctorServiceError extends Error {
    constructor(statusCode, code, message) {
        super(message);
        this.name = "DoctorServiceError";
        this.statusCode = statusCode;
        this.code = code;
    }
}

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

        const existing = await findDoctorProfileByUserId(connection, userId);
        if (!existing || !existing.doctor_profile_id) {
            await connection.rollback();
            throw new DoctorServiceError(
                404,
                "DOCTOR_PROFILE_NOT_FOUND",
                "Doctor profile not found for this account."
            );
        }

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
