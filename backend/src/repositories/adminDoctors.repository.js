const SORT_COLUMN_MAP = {
    createdAt: "dp.created_at",
    updatedAt: "dp.updated_at",
    fullName: "u.full_name",
    yearsOfExperience: "dp.years_of_experience",
    profileStatus: "dp.profile_status",
};

export const listDoctorApplications = async (
    connection,
    { page, limit, search, status, specialtyId, sortBy, sortOrder }
) => {
    const conditions = [];
    const params = [];

    if (status && status !== "ALL") {
        conditions.push("dp.profile_status = ?");
        params.push(status);
    }

    if (search) {
        const like = `%${search}%`;
        conditions.push(
            "(u.full_name LIKE ? OR u.email LIKE ? OR u.phone_number LIKE ? OR dp.medical_registration_number LIKE ?)"
        );
        params.push(like, like, like, like);
    }

    if (specialtyId !== null) {
        conditions.push(
            `EXISTS (
                SELECT 1
                FROM doctor_specialties ds_filter
                WHERE ds_filter.doctor_profile_id = dp.id
                  AND ds_filter.specialty_id = ?
            )`
        );
        params.push(specialtyId);
    }

    const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(" AND ")}` : "";
    const orderCol = SORT_COLUMN_MAP[sortBy] || "dp.created_at";
    const orderDir = sortOrder === "asc" ? "ASC" : "DESC";
    const offset = (page - 1) * limit;

    const [countRows] = await connection.execute(
        `SELECT COUNT(*) AS total
         FROM doctor_profiles dp
         JOIN users u ON u.id = dp.user_id
         ${whereClause}`,
        params
    );
    const total = Number(countRows[0]?.total || 0);

    const [rows] = await connection.execute(
        `SELECT
            dp.id AS doctor_profile_id,
            u.id AS user_id,
            u.full_name,
            u.email,
            u.phone_number,
            dp.medical_registration_number,
            dp.registration_council,
            dp.registration_state,
            dp.years_of_experience,
            dp.profile_status,
            dp.created_at,
            dp.updated_at
         FROM doctor_profiles dp
         JOIN users u ON u.id = dp.user_id
         ${whereClause}
         ORDER BY ${orderCol} ${orderDir}, dp.id DESC
         LIMIT ? OFFSET ?`,
        [...params, String(limit), String(offset)]
    );

    const doctorIds = rows.map((r) => r.doctor_profile_id);
    const specialtiesByDoctor = new Map();

    if (doctorIds.length > 0) {
        const placeholders = doctorIds.map(() => "?").join(", ");
        const [specRows] = await connection.execute(
            `SELECT
                ds.doctor_profile_id,
                s.id,
                s.specialty_code,
                s.specialty_name,
                ds.is_primary
             FROM doctor_specialties ds
             JOIN specialties s ON s.id = ds.specialty_id
             WHERE ds.doctor_profile_id IN (${placeholders})
             ORDER BY ds.is_primary DESC, s.specialty_name ASC`,
            doctorIds
        );

        for (const s of specRows) {
            const list = specialtiesByDoctor.get(s.doctor_profile_id) || [];
            list.push({
                id: s.id,
                specialtyCode: s.specialty_code,
                specialtyName: s.specialty_name,
                isPrimary: Boolean(s.is_primary),
            });
            specialtiesByDoctor.set(s.doctor_profile_id, list);
        }
    }

    return { total, rows, specialtiesByDoctor };
};

export const findDoctorApplicationById = async (connection, doctorProfileId) => {
    const [rows] = await connection.execute(
        `SELECT
            dp.id AS doctor_profile_id,
            u.id AS user_id,
            u.full_name,
            u.email,
            u.phone_number,
            u.account_status,
            u.phone_verified_at,
            u.created_at AS user_created_at,
            dp.professional_title,
            dp.medical_registration_number,
            dp.registration_council,
            dp.registration_state,
            dp.years_of_experience,
            dp.biography,
            dp.profile_status,
            dp.submitted_at,
            dp.submission_version,
            dp.reviewed_by_user_id,
            dp.reviewed_at,
            dp.review_notes,
            dp.created_at,
            dp.updated_at
         FROM doctor_profiles dp
         JOIN users u ON u.id = dp.user_id
         WHERE dp.id = ?
         LIMIT 1`,
        [doctorProfileId]
    );
    return rows[0] || null;
};

export const findDoctorApplicationForUpdate = async (connection, doctorProfileId) => {
    const [rows] = await connection.execute(
        `SELECT id, profile_status, submission_version
         FROM doctor_profiles
         WHERE id = ?
         LIMIT 1
         FOR UPDATE`,
        [doctorProfileId]
    );
    return rows[0] || null;
};

export const findDoctorSpecialties = async (connection, doctorProfileId) => {
    const [rows] = await connection.execute(
        `SELECT s.id, s.specialty_code, s.specialty_name, ds.is_primary
         FROM doctor_specialties ds
         JOIN specialties s ON s.id = ds.specialty_id
         WHERE ds.doctor_profile_id = ?
         ORDER BY ds.is_primary DESC, s.specialty_name ASC`,
        [doctorProfileId]
    );
    return rows;
};

export const findDoctorQualifications = async (connection, doctorProfileId) => {
    const [rows] = await connection.execute(
        `SELECT
            id,
            qualification_name,
            institution_name,
            university_name,
            graduation_year,
            country,
            display_order,
            created_at,
            updated_at
         FROM doctor_qualifications
         WHERE doctor_profile_id = ?
         ORDER BY display_order ASC, id ASC`,
        [doctorProfileId]
    );
    return rows;
};

// Explicitly omits storage_key, storage_provider, and checksum_sha256
export const findDoctorDocumentsMeta = async (connection, doctorProfileId) => {
    const [rows] = await connection.execute(
        `SELECT
            id,
            document_type,
            document_label,
            original_file_name,
            mime_type,
            file_size_bytes,
            verification_status,
            uploaded_at,
            reviewed_at,
            review_notes
         FROM doctor_verification_documents
         WHERE doctor_profile_id = ?
         ORDER BY uploaded_at DESC, id DESC`,
        [doctorProfileId]
    );
    return rows;
};

// Internal streaming lookup only — NEVER expose storage_key in JSON responses
export const findDoctorDocumentByIdAndDoctor = async (connection, doctorProfileId, documentId) => {
    const [rows] = await connection.execute(
        `SELECT
            id,
            doctor_profile_id,
            storage_key,
            original_file_name,
            mime_type,
            file_size_bytes
         FROM doctor_verification_documents
         WHERE id = ?
           AND doctor_profile_id = ?
         LIMIT 1`,
        [documentId, doctorProfileId]
    );
    return rows[0] || null;
};

export const findDoctorVerificationHistory = async (connection, doctorProfileId) => {
    const [rows] = await connection.execute(
        `SELECT
            dvh.id,
            dvh.from_status,
            dvh.to_status,
            dvh.action_type,
            dvh.actor_type,
            dvh.changed_by_user_id,
            u.full_name AS changed_by_name,
            dvh.message_to_doctor,
            dvh.internal_notes,
            dvh.submission_version,
            dvh.created_at
         FROM doctor_verification_history dvh
         LEFT JOIN users u ON u.id = dvh.changed_by_user_id
         WHERE dvh.doctor_profile_id = ?
         ORDER BY dvh.created_at DESC, dvh.id DESC`,
        [doctorProfileId]
    );
    return rows;
};

export const updateDoctorVerificationStatus = async (
    connection,
    { doctorProfileId, newStatus, adminUserId, reviewNotes }
) => {
    await connection.execute(
        `UPDATE doctor_profiles
         SET profile_status = ?,
             reviewed_by_user_id = ?,
             reviewed_at = CURRENT_TIMESTAMP,
             review_notes = ?
         WHERE id = ?`,
        [newStatus, adminUserId, reviewNotes, doctorProfileId]
    );
};

export const insertDoctorVerificationHistory = async (
    connection,
    {
        doctorProfileId,
        fromStatus,
        toStatus,
        actionType,
        adminUserId,
        messageToDoctor,
        internalNotes,
        submissionVersion,
    }
) => {
    const [result] = await connection.execute(
        `INSERT INTO doctor_verification_history (
            doctor_profile_id,
            from_status,
            to_status,
            action_type,
            actor_type,
            changed_by_user_id,
            message_to_doctor,
            internal_notes,
            submission_version
         ) VALUES (?, ?, ?, ?, 'ADMIN', ?, ?, ?, ?)`,
        [
            doctorProfileId,
            fromStatus,
            toStatus,
            actionType,
            adminUserId,
            messageToDoctor,
            internalNotes,
            submissionVersion,
        ]
    );
    return result.insertId;
};
