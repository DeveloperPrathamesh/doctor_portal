export const getUserSummaryCounts = async (connection) => {
    const [rows] = await connection.execute(
        `SELECT
            COUNT(*) AS total,
            COALESCE(SUM(CASE WHEN account_status = 'ACTIVE' THEN 1 ELSE 0 END), 0) AS active_count,
            COALESCE(SUM(CASE WHEN account_status = 'PENDING_VERIFICATION' THEN 1 ELSE 0 END), 0) AS pending_verification_count,
            COALESCE(SUM(CASE WHEN account_status = 'SUSPENDED' THEN 1 ELSE 0 END), 0) AS suspended_count,
            COALESCE(SUM(CASE WHEN account_status = 'CLOSED' THEN 1 ELSE 0 END), 0) AS closed_count
         FROM users`
    );
    return rows[0];
};

export const getDoctorSummaryCounts = async (connection) => {
    const [rows] = await connection.execute(
        `SELECT
            COUNT(*) AS total,
            COALESCE(SUM(CASE WHEN profile_status = 'DRAFT' THEN 1 ELSE 0 END), 0) AS draft_count,
            COALESCE(SUM(CASE WHEN profile_status = 'PENDING_REVIEW' THEN 1 ELSE 0 END), 0) AS pending_review_count,
            COALESCE(SUM(CASE WHEN profile_status = 'NEEDS_INFORMATION' THEN 1 ELSE 0 END), 0) AS needs_information_count,
            COALESCE(SUM(CASE WHEN profile_status = 'APPROVED' THEN 1 ELSE 0 END), 0) AS approved_count,
            COALESCE(SUM(CASE WHEN profile_status = 'REJECTED' THEN 1 ELSE 0 END), 0) AS rejected_count,
            COALESCE(SUM(CASE WHEN profile_status = 'SUSPENDED' THEN 1 ELSE 0 END), 0) AS suspended_count
         FROM doctor_profiles`
    );
    return rows[0];
};

export const getClinicSummaryCounts = async (connection) => {
    const [rows] = await connection.execute(
        `SELECT
            COUNT(*) AS total,
            COALESCE(SUM(CASE WHEN listing_status = 'ACTIVE' THEN 1 ELSE 0 END), 0) AS active_count,
            COALESCE(SUM(CASE WHEN listing_status = 'INACTIVE' THEN 1 ELSE 0 END), 0) AS inactive_count,
            COALESCE(SUM(CASE WHEN listing_status = 'SUSPENDED' THEN 1 ELSE 0 END), 0) AS suspended_count
         FROM clinics`
    );
    return rows[0];
};

export const getPendingClinicClaimCount = async (connection) => {
    const [rows] = await connection.execute(
        `SELECT COUNT(*) AS total
         FROM clinic_claim_requests
         WHERE claim_status = 'PENDING'`
    );
    return Number(rows[0]?.total || 0);
};

export const getRecentPlatformActivity = async (connection, limit = 8) => {
    const safeLimit = Math.min(Math.max(Number(limit) || 8, 1), 25);
    const [rows] = await connection.execute(
        `(
            SELECT
                CONCAT('doc_ver_', dvh.id) AS event_id,
                'DOCTOR_VERIFICATION' AS event_type,
                dvh.action_type AS action,
                dvh.to_status AS status,
                u.full_name AS subject_name,
                dvh.created_at AS occurred_at
            FROM doctor_verification_history dvh
            JOIN doctor_profiles dp ON dp.id = dvh.doctor_profile_id
            JOIN users u ON u.id = dp.user_id
        )
        UNION ALL
        (
            SELECT
                CONCAT('clinic_claim_', ccr.id) AS event_id,
                'CLINIC_CLAIM' AS event_type,
                'CLAIM_SUBMITTED' AS action,
                ccr.claim_status AS status,
                c.clinic_name AS subject_name,
                ccr.submitted_at AS occurred_at
            FROM clinic_claim_requests ccr
            JOIN clinics c ON c.id = ccr.clinic_id
        )
        ORDER BY occurred_at DESC
        LIMIT ?`,
        [String(safeLimit)]
    );
    return rows;
};
