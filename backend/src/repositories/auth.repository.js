export const findRoleByCode = async (connection, roleCode) => {
    const [rows] = await connection.execute(
        `SELECT id, role_code
         FROM roles
         WHERE role_code = ?
         LIMIT 1`,
        [roleCode]
    );
    return rows[0] || null;
};

export const createUser = async (
    connection,
    { fullName, phoneNumber, email, passwordHash, isPhoneVerified = false }
) => {
    const accountStatus = isPhoneVerified ? "ACTIVE" : "PENDING_VERIFICATION";
    const [result] = await connection.execute(
        `INSERT INTO users (
            phone_number,
            email,
            password_hash,
            full_name,
            account_status,
            phone_verified_at
         ) VALUES (?, ?, ?, ?, ?, ?)`,
        [
            phoneNumber,
            email,
            passwordHash,
            fullName,
            accountStatus,
            isPhoneVerified ? new Date() : null,
        ]
    );
    return result.insertId;
};

export const findUserByPhone = async (connection, phoneNumber) => {
    const [rows] = await connection.execute(
        `SELECT id, full_name, phone_number, email, password_hash, account_status
         FROM users
         WHERE phone_number = ?
         LIMIT 1`,
        [phoneNumber]
    );
    return rows[0] || null;
};

export const findUserByEmail = async (connection, email) => {
    const [rows] = await connection.execute(
        `SELECT id, full_name, phone_number, email, password_hash, account_status
         FROM users
         WHERE email = ?
         LIMIT 1`,
        [email]
    );
    return rows[0] || null;
};

export const findUserRoles = async (connection, userId) => {
    const [rows] = await connection.execute(
        `SELECT r.role_code
         FROM user_roles ur
         JOIN roles r ON r.id = ur.role_id
         WHERE ur.user_id = ?
         ORDER BY r.role_code`,
        [userId]
    );
    return rows.map((row) => row.role_code);
};

export const findUserPermissions = async (connection, userId) => {
    const [rows] = await connection.execute(
        `SELECT DISTINCT p.permission_code
         FROM user_roles ur
         JOIN role_permissions rp ON rp.role_id = ur.role_id
         JOIN permissions p ON p.id = rp.permission_id
         WHERE ur.user_id = ?
         ORDER BY p.permission_code`,
        [userId]
    );
    return rows.map((row) => row.permission_code);
};

export const createAuthSession = async (
    connection,
    { userId, refreshTokenHash, tokenFamilyId, userAgent, ipAddress, expiresAt }
) => {
    const [result] = await connection.execute(
        `INSERT INTO auth_sessions (
            user_id,
            refresh_token_hash,
            token_family_id,
            user_agent,
            ip_address,
            expires_at
         ) VALUES (?, ?, ?, ?, ?, ?)`,
        [userId, refreshTokenHash, tokenFamilyId, userAgent, ipAddress, expiresAt]
    );
    return result.insertId;
};

export const updateLastLoginAt = async (connection, userId) => {
    await connection.execute(
        `UPDATE users
         SET last_login_at = CURRENT_TIMESTAMP
         WHERE id = ?`,
        [userId]
    );
};

export const findUserById = async (connection, userId) => {
    const [rows] = await connection.execute(
        `SELECT id, full_name, phone_number, email, account_status, phone_verified_at, email_verified_at, last_login_at
         FROM users
         WHERE id = ?
         LIMIT 1`,
        [userId]
    );
    return rows[0] || null;
};

export const findSessionByTokenHashForUpdate = async (connection, refreshTokenHash) => {
    const [rows] = await connection.execute(
        `SELECT id, user_id, refresh_token_hash, token_family_id, expires_at, revoked_at, revoked_reason, replaced_by_session_id
         FROM auth_sessions
         WHERE refresh_token_hash = ?
         LIMIT 1
         FOR UPDATE`,
        [refreshTokenHash]
    );
    return rows[0] || null;
};

export const revokeSession = async (
    connection,
    { sessionId, reason, replacedBySessionId = null }
) => {
    await connection.execute(
        `UPDATE auth_sessions
         SET revoked_at = COALESCE(revoked_at, CURRENT_TIMESTAMP),
             revoked_reason = COALESCE(revoked_reason, ?),
             replaced_by_session_id = COALESCE(replaced_by_session_id, ?),
             last_used_at = CURRENT_TIMESTAMP
         WHERE id = ?`,
        [reason, replacedBySessionId, sessionId]
    );
};

export const revokeSessionFamily = async (connection, { tokenFamilyId, reason }) => {
    await connection.execute(
        `UPDATE auth_sessions
         SET revoked_at = CURRENT_TIMESTAMP,
             revoked_reason = ?
         WHERE token_family_id = ?
           AND revoked_at IS NULL`,
        [reason, tokenFamilyId]
    );
};

export const revokeSessionByTokenHash = async (connection, { refreshTokenHash, reason }) => {
    await connection.execute(
        `UPDATE auth_sessions
         SET revoked_at = COALESCE(revoked_at, CURRENT_TIMESTAMP),
             revoked_reason = COALESCE(revoked_reason, ?)
         WHERE refresh_token_hash = ?
           AND revoked_at IS NULL`,
        [reason, refreshTokenHash]
    );
};

export const invalidateActiveOtpsByPhone = async (
    connection,
    { phoneNumber, purpose = "PHONE_VERIFICATION" }
) => {
    await connection.execute(
        `UPDATE phone_otp_logs
         SET invalidated_at = CURRENT_TIMESTAMP
         WHERE phone_number = ?
           AND purpose = ?
           AND is_used = 0
           AND verified_at IS NULL
           AND invalidated_at IS NULL`,
        [phoneNumber, purpose]
    );
};

export const createOtpLog = async (
    connection,
    { userId = null, phoneNumber, purpose = "PHONE_VERIFICATION", otpCode, expiresAt }
) => {
    const [result] = await connection.execute(
        `INSERT INTO phone_otp_logs (
            user_id,
            phone_number,
            purpose,
            otp_code,
            expires_at
         ) VALUES (?, ?, ?, ?, ?)`,
        [userId, phoneNumber, purpose, otpCode, expiresAt]
    );
    return result.insertId;
};

export const findLatestOtpCreatedAtByPhone = async (
    connection,
    { phoneNumber, purpose = "PHONE_VERIFICATION" }
) => {
    const [rows] = await connection.execute(
        `SELECT created_at
         FROM phone_otp_logs
         WHERE phone_number = ?
           AND purpose = ?
         ORDER BY id DESC
         LIMIT 1`,
        [phoneNumber, purpose]
    );
    return rows[0]?.created_at || null;
};

export const findLatestActiveOtpByPhoneForUpdate = async (
    connection,
    { phoneNumber, purpose = "PHONE_VERIFICATION" }
) => {
    const [rows] = await connection.execute(
        `SELECT id, user_id, phone_number, otp_code, attempts, max_attempts, expires_at
         FROM phone_otp_logs
         WHERE phone_number = ?
           AND purpose = ?
           AND is_used = 0
           AND verified_at IS NULL
           AND invalidated_at IS NULL
         ORDER BY id DESC
         LIMIT 1
         FOR UPDATE`,
        [phoneNumber, purpose]
    );
    return rows[0] || null;
};

export const findRecentVerifiedOtpByPhone = async (
    connection,
    { phoneNumber, purpose = "PHONE_VERIFICATION", windowMinutes = 30 }
) => {
    const [rows] = await connection.execute(
        `SELECT id
         FROM phone_otp_logs
         WHERE phone_number = ?
           AND purpose = ?
           AND is_used = 1
           AND verified_at IS NOT NULL
           AND user_id IS NULL
           AND verified_at >= DATE_SUB(CURRENT_TIMESTAMP, INTERVAL ? MINUTE)
         ORDER BY id DESC
         LIMIT 1
         FOR UPDATE`,
        [phoneNumber, purpose, windowMinutes]
    );
    return rows[0] || null;
};

export const attachOtpToUser = async (connection, { otpId, userId }) => {
    await connection.execute(
        `UPDATE phone_otp_logs
         SET user_id = ?
         WHERE id = ?`,
        [userId, otpId]
    );
};

export const incrementOtpAttempts = async (connection, otpId) => {
    await connection.execute(
        `UPDATE phone_otp_logs
         SET attempts = attempts + 1
         WHERE id = ?`,
        [otpId]
    );
};

export const markOtpVerified = async (connection, otpId) => {
    await connection.execute(
        `UPDATE phone_otp_logs
         SET is_used = 1,
             verified_at = CURRENT_TIMESTAMP
         WHERE id = ?`,
        [otpId]
    );
};

export const activateUserPhone = async (connection, userId) => {
    await connection.execute(
        `UPDATE users
         SET phone_verified_at = CURRENT_TIMESTAMP,
             account_status = 'ACTIVE'
         WHERE id = ?
           AND account_status = 'PENDING_VERIFICATION'`,
        [userId]
    );
};

export const assignUserRole = async (connection, { userId, roleId }) => {
    await connection.execute(
        `INSERT INTO user_roles (
            user_id,
            role_id,
            assigned_by_user_id
         ) VALUES (?, ?, NULL)`,
        [userId, roleId]
    );
};

export const createPatientProfile = async (
    connection,
    {
        userId,
        dateOfBirth,
        gender,
        bloodGroup,
        emergencyContactName,
        emergencyContactPhone,
    }
) => {
    const [result] = await connection.execute(
        `INSERT INTO patient_profiles (
            user_id,
            date_of_birth,
            gender,
            blood_group,
            emergency_contact_name,
            emergency_contact_phone
         ) VALUES (?, ?, ?, ?, ?, ?)`,
        [
            userId,
            dateOfBirth,
            gender,
            bloodGroup,
            emergencyContactName,
            emergencyContactPhone,
        ]
    );
    return result.insertId;
};

export const createDoctorProfile = async (
    connection,
    {
        userId,
        professionalTitle,
        medicalRegistrationNumber,
        registrationCouncil,
        registrationState,
        yearsOfExperience,
        biography,
    }
) => {
    const [result] = await connection.execute(
        `INSERT INTO doctor_profiles (
            user_id,
            professional_title,
            medical_registration_number,
            registration_council,
            registration_state,
            years_of_experience,
            biography,
            profile_status
         ) VALUES (?, ?, ?, ?, ?, ?, ?, 'DRAFT')`,
        [
            userId,
            professionalTitle,
            medicalRegistrationNumber,
            registrationCouncil,
            registrationState,
            yearsOfExperience,
            biography,
        ]
    );
    return result.insertId;
};
