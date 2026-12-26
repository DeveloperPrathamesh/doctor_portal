import pool from "../config/database.js";
import {
    findPatientProfileByUserId,
    updatePatientUserFields,
    updatePatientProfileFields,
} from "../repositories/patients.repository.js";

export class PatientServiceError extends Error {
    constructor(statusCode, code, message) {
        super(message);
        this.name = "PatientServiceError";
        this.statusCode = statusCode;
        this.code = code;
    }
}

const formatPatientProfile = (row) => ({
    userId: row.user_id,
    fullName: row.full_name,
    phoneNumber: row.phone_number,
    email: row.email,
    accountStatus: row.account_status,
    phoneVerifiedAt: row.phone_verified_at,
    patientProfileId: row.patient_profile_id,
    dateOfBirth: row.date_of_birth,
    gender: row.gender,
    bloodGroup: row.blood_group,
    emergencyContactName: row.emergency_contact_name,
    emergencyContactPhone: row.emergency_contact_phone,
});

export const getMyPatientProfile = async (userId) => {
    const row = await findPatientProfileByUserId(pool, userId);

    if (!row || !row.patient_profile_id) {
        throw new PatientServiceError(
            404,
            "PATIENT_PROFILE_NOT_FOUND",
            "Patient profile not found for this account."
        );
    }

    return formatPatientProfile(row);
};

export const updateMyPatientProfile = async (userId, payload) => {
    const connection = await pool.getConnection();
    try {
        await connection.beginTransaction();

        const existing = await findPatientProfileByUserId(connection, userId);
        if (!existing || !existing.patient_profile_id) {
            await connection.rollback();
            throw new PatientServiceError(
                404,
                "PATIENT_PROFILE_NOT_FOUND",
                "Patient profile not found for this account."
            );
        }

        await updatePatientUserFields(connection, {
            userId,
            fullName: payload.fullName,
            email: payload.email,
        });

        await updatePatientProfileFields(connection, {
            userId,
            dateOfBirth: payload.dateOfBirth,
            gender: payload.gender,
            bloodGroup: payload.bloodGroup,
            emergencyContactName: payload.emergencyContactName,
            emergencyContactPhone: payload.emergencyContactPhone,
        });

        const updated = await findPatientProfileByUserId(connection, userId);

        await connection.commit();

        return formatPatientProfile(updated);
    } catch (error) {
        if (!(error instanceof PatientServiceError)) {
            try {
                await connection.rollback();
            } catch {
                // Ignore rollback errors
            }
        }

        if (error instanceof PatientServiceError) {
            throw error;
        }

        if (error?.code === "ER_DUP_ENTRY" || error?.errno === 1062) {
            const msg = error?.sqlMessage || error?.message || "";
            if (msg.includes("uq_users_email")) {
                throw new PatientServiceError(
                    409,
                    "EMAIL_ALREADY_EXISTS",
                    "An account with this email address already exists."
                );
            }
            throw new PatientServiceError(
                409,
                "DUPLICATE_ENTRY",
                "Provided profile details conflict with an existing account."
            );
        }

        if (error?.code === "ER_CHECK_CONSTRAINT_VIOLATED" || error?.errno === 3819) {
            throw new PatientServiceError(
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
