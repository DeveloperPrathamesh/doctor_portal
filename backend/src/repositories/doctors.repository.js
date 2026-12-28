export const findDistinctRegistrationOptions = async (connection) => {
    const [stateRows] = await connection.execute(
        `SELECT DISTINCT TRIM(registration_state) AS value
         FROM doctor_profiles
         WHERE registration_state IS NOT NULL AND TRIM(registration_state) <> ''
         ORDER BY value ASC`
    );
    const [councilRows] = await connection.execute(
        `SELECT DISTINCT TRIM(registration_council) AS value
         FROM doctor_profiles
         WHERE registration_council IS NOT NULL AND TRIM(registration_council) <> ''
         ORDER BY value ASC`
    );
    return {
        states: stateRows.map((row) => row.value),
        councils: councilRows.map((row) => row.value),
    };
};

export const findAllActiveSpecialties = async (connection) => {
    const [rows] = await connection.execute(
        `SELECT id, specialty_code, specialty_name
         FROM specialties
         WHERE is_active = 1
         ORDER BY specialty_name ASC`
    );
    return rows;
};

export const findDoctorProfileByUserId = async (connection, userId) => {
    const [rows] = await connection.execute(
        `SELECT
            u.id AS user_id,
            u.full_name,
            u.email,
            u.phone_number,
            u.account_status,
            u.phone_verified_at,
            dp.id AS doctor_profile_id,
            dp.professional_title,
            dp.medical_registration_number,
            dp.registration_council,
            dp.registration_state,
            dp.years_of_experience,
            dp.biography,
            dp.profile_status,
            dp.submitted_at,
            dp.submission_version,
            dp.reviewed_at,
            dp.review_notes
         FROM users u
         LEFT JOIN doctor_profiles dp ON dp.user_id = u.id
         WHERE u.id = ?
         LIMIT 1`,
        [userId]
    );
    return rows[0] || null;
};

export const findDoctorProfileForUpdate = async (connection, userId) => {
    const [rows] = await connection.execute(
        `SELECT id, user_id, profile_status
         FROM doctor_profiles
         WHERE user_id = ?
         LIMIT 1
         FOR UPDATE`,
        [userId]
    );
    return rows[0] || null;
};

export const findDoctorSubmissionContextForUpdate = async (connection, userId) => {
    const [rows] = await connection.execute(
        `SELECT
            dp.id,
            dp.user_id,
            dp.profile_status,
            dp.submission_version,
            dp.medical_registration_number,
            dp.registration_council,
            dp.registration_state,
            dp.professional_title,
            u.full_name,
            u.phone_number,
            u.email
         FROM doctor_profiles dp
         JOIN users u ON u.id = dp.user_id
         WHERE dp.user_id = ?
         LIMIT 1
         FOR UPDATE`,
        [userId]
    );
    return rows[0] || null;
};

export const countActiveDoctorSpecialties = async (connection, doctorProfileId) => {
    const [rows] = await connection.execute(
        `SELECT COUNT(*) AS cnt
         FROM doctor_specialties ds
         JOIN specialties s ON s.id = ds.specialty_id
         WHERE ds.doctor_profile_id = ?
           AND s.is_active = 1`,
        [doctorProfileId]
    );
    return Number(rows[0]?.cnt || 0);
};

export const countDoctorQualifications = async (connection, doctorProfileId) => {
    const [rows] = await connection.execute(
        `SELECT COUNT(*) AS cnt
         FROM doctor_qualifications
         WHERE doctor_profile_id = ?`,
        [doctorProfileId]
    );
    return Number(rows[0]?.cnt || 0);
};

export const findDoctorDocumentTypes = async (connection, doctorProfileId) => {
    const [rows] = await connection.execute(
        `SELECT DISTINCT document_type
         FROM doctor_verification_documents
         WHERE doctor_profile_id = ?`,
        [doctorProfileId]
    );
    return rows.map((r) => r.document_type);
};

export const markDoctorProfileSubmitted = async (
    connection,
    { doctorProfileId, newVersion }
) => {
    await connection.execute(
        `UPDATE doctor_profiles
         SET profile_status = 'PENDING_REVIEW',
             submitted_at = CURRENT_TIMESTAMP,
             submission_version = ?
         WHERE id = ?`,
        [newVersion, doctorProfileId]
    );
    const [rows] = await connection.execute(
        `SELECT submitted_at, submission_version
         FROM doctor_profiles
         WHERE id = ?
         LIMIT 1`,
        [doctorProfileId]
    );
    return rows[0];
};

export const insertDoctorSubmissionHistory = async (
    connection,
    { doctorProfileId, userId, submissionVersion }
) => {
    const [result] = await connection.execute(
        `INSERT INTO doctor_verification_history (
            doctor_profile_id,
            from_status,
            to_status,
            action_type,
            actor_type,
            changed_by_user_id,
            submission_version
         ) VALUES (?, 'DRAFT', 'PENDING_REVIEW', 'SUBMITTED', 'DOCTOR', ?, ?)`,
        [doctorProfileId, userId, submissionVersion]
    );
    return result.insertId;
};

// Explicitly excludes admin-only internal_notes
export const findMyDoctorVerificationHistory = async (connection, doctorProfileId) => {
    const [rows] = await connection.execute(
        `SELECT
            id,
            from_status,
            to_status,
            action_type,
            actor_type,
            message_to_doctor,
            submission_version,
            created_at
         FROM doctor_verification_history
         WHERE doctor_profile_id = ?
         ORDER BY created_at DESC, id DESC`,
        [doctorProfileId]
    );
    return rows;
};

export const findDoctorSpecialties = async (connection, doctorProfileId) => {
    const [rows] = await connection.execute(
        `SELECT
            s.id,
            s.specialty_code,
            s.specialty_name,
            ds.is_primary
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
export const findDoctorVerificationDocumentsMeta = async (connection, doctorProfileId) => {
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

// Internal streaming lookup only — NEVER return storage_key in JSON responses
export const findDoctorDocumentStorageByIdAndDoctor = async (
    connection,
    doctorProfileId,
    documentId
) => {
    const [rows] = await connection.execute(
        `SELECT id, doctor_profile_id, storage_key, original_file_name, mime_type, file_size_bytes
         FROM doctor_verification_documents
         WHERE id = ?
           AND doctor_profile_id = ?
         LIMIT 1`,
        [documentId, doctorProfileId]
    );
    return rows[0] || null;
};

export const insertDoctorVerificationDocument = async (
    connection,
    {
        doctorProfileId,
        documentType,
        documentLabel,
        storageProvider = "PRIVATE_LOCAL",
        storageKey,
        originalFileName,
        mimeType,
        fileSizeBytes,
        checksumSha256,
        uploadedByUserId,
    }
) => {
    const [result] = await connection.execute(
        `INSERT INTO doctor_verification_documents (
            doctor_profile_id,
            document_type,
            document_label,
            storage_provider,
            storage_key,
            original_file_name,
            mime_type,
            file_size_bytes,
            checksum_sha256,
            verification_status,
            uploaded_by_user_id
         ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'PENDING', ?)`,
        [
            doctorProfileId,
            documentType,
            documentLabel,
            storageProvider,
            storageKey,
            originalFileName,
            mimeType,
            fileSizeBytes,
            checksumSha256,
            uploadedByUserId,
        ]
    );
    return result.insertId;
};

export const findActiveSpecialtyIds = async (connection, specialtyIds) => {
    if (specialtyIds.length === 0) return [];
    const placeholders = specialtyIds.map(() => "?").join(", ");
    const [rows] = await connection.execute(
        `SELECT id
         FROM specialties
         WHERE id IN (${placeholders})
           AND is_active = 1`,
        specialtyIds
    );
    return rows.map((row) => row.id);
};

export const updateDoctorUserFields = async (connection, { userId, fullName, email }) => {
    await connection.execute(
        `UPDATE users
         SET full_name = ?,
             email = ?
         WHERE id = ?`,
        [fullName, email, userId]
    );
};

// Intentionally never updates registration number, council, state, or profile_status
export const updateDoctorProfileFields = async (
    connection,
    { doctorProfileId, professionalTitle, yearsOfExperience, biography }
) => {
    await connection.execute(
        `UPDATE doctor_profiles
         SET professional_title = ?,
             years_of_experience = ?,
             biography = ?
         WHERE id = ?`,
        [professionalTitle, yearsOfExperience, biography, doctorProfileId]
    );
};

export const replaceDoctorSpecialties = async (connection, doctorProfileId, specialties) => {
    await connection.execute(
        `DELETE FROM doctor_specialties WHERE doctor_profile_id = ?`,
        [doctorProfileId]
    );

    if (specialties.length === 0) return;

    for (const item of specialties) {
        await connection.execute(
            `INSERT INTO doctor_specialties (doctor_profile_id, specialty_id, is_primary)
             VALUES (?, ?, ?)`,
            [doctorProfileId, item.specialtyId, item.isPrimary ? 1 : 0]
        );
    }
};

export const replaceDoctorQualifications = async (connection, doctorProfileId, qualifications) => {
    await connection.execute(
        `DELETE FROM doctor_qualifications WHERE doctor_profile_id = ?`,
        [doctorProfileId]
    );

    if (qualifications.length === 0) return;

    for (let i = 0; i < qualifications.length; i++) {
        const q = qualifications[i];
        await connection.execute(
            `INSERT INTO doctor_qualifications (
                doctor_profile_id,
                qualification_name,
                institution_name,
                university_name,
                graduation_year,
                country,
                display_order
             ) VALUES (?, ?, ?, ?, ?, ?, ?)`,
            [
                doctorProfileId,
                q.qualificationName,
                q.institutionName,
                q.universityName,
                q.graduationYear,
                q.country,
                q.displayOrder ?? i,
            ]
        );
    }
};
