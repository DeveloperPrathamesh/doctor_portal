export const findPatientProfileByUserId = async (connection, userId) => {
    const [rows] = await connection.execute(
        `SELECT
            u.id AS user_id,
            u.full_name,
            u.phone_number,
            u.email,
            u.account_status,
            u.phone_verified_at,
            pp.id AS patient_profile_id,
            DATE_FORMAT(pp.date_of_birth, '%Y-%m-%d') AS date_of_birth,
            pp.gender,
            pp.blood_group,
            pp.emergency_contact_name,
            pp.emergency_contact_phone
         FROM users u
         LEFT JOIN patient_profiles pp ON pp.user_id = u.id
         WHERE u.id = ?
         LIMIT 1`,
        [userId]
    );
    return rows[0] || null;
};

export const updatePatientUserFields = async (connection, { userId, fullName, email }) => {
    await connection.execute(
        `UPDATE users
         SET full_name = ?,
             email = ?
         WHERE id = ?`,
        [fullName, email, userId]
    );
};

export const updatePatientProfileFields = async (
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
        `UPDATE patient_profiles
         SET date_of_birth = ?,
             gender = ?,
             blood_group = ?,
             emergency_contact_name = ?,
             emergency_contact_phone = ?
         WHERE user_id = ?`,
        [
            dateOfBirth,
            gender,
            bloodGroup,
            emergencyContactName,
            emergencyContactPhone,
            userId,
        ]
    );
    return result.affectedRows;
};
