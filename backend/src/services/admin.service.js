import pool from "../config/database.js";
import {
    getUserSummaryCounts,
    getDoctorSummaryCounts,
    getClinicSummaryCounts,
    getPendingClinicClaimCount,
    getRecentPlatformActivity,
} from "../repositories/admin.repository.js";

const toInt = (val) => Number(val || 0);

export const getAdminDashboardOverview = async () => {
    const [users, doctors, clinics, pendingClinicClaims, recentActivityRows] =
        await Promise.all([
            getUserSummaryCounts(pool),
            getDoctorSummaryCounts(pool),
            getClinicSummaryCounts(pool),
            getPendingClinicClaimCount(pool),
            getRecentPlatformActivity(pool, 8),
        ]);

    const pendingDoctorVerifications = toInt(doctors.pending_review_count);

    return {
        metrics: {
            totalRegisteredUsers: toInt(users.total),
            totalDoctors: toInt(doctors.total),
            pendingDoctorVerifications,
            totalClinics: toInt(clinics.total),
            pendingClinicClaims,
            activeSubscriptions: {
                status: "NOT_CONFIGURED",
                value: null,
            },
            totalPlatformRevenue: {
                status: "NOT_CONFIGURED",
                value: null,
            },
        },
        breakdowns: {
            userAccountStatus: {
                ACTIVE: toInt(users.active_count),
                PENDING_VERIFICATION: toInt(users.pending_verification_count),
                SUSPENDED: toInt(users.suspended_count),
                CLOSED: toInt(users.closed_count),
            },
            doctorProfileStatus: {
                DRAFT: toInt(doctors.draft_count),
                PENDING_REVIEW: pendingDoctorVerifications,
                NEEDS_INFORMATION: toInt(doctors.needs_information_count),
                APPROVED: toInt(doctors.approved_count),
                REJECTED: toInt(doctors.rejected_count),
                SUSPENDED: toInt(doctors.suspended_count),
            },
            clinicListingStatus: {
                ACTIVE: toInt(clinics.active_count),
                INACTIVE: toInt(clinics.inactive_count),
                SUSPENDED: toInt(clinics.suspended_count),
            },
        },
        pendingActions: {
            pendingDoctorVerifications,
            pendingClinicClaims,
        },
        recentActivity: {
            status: "PARTIAL_SOURCE",
            items: recentActivityRows.map((row) => ({
                id: row.event_id,
                type: row.event_type,
                action: row.action,
                status: row.status,
                subjectName: row.subject_name,
                occurredAt: row.occurred_at,
            })),
        },
        generatedAt: new Date().toISOString(),
    };
};
