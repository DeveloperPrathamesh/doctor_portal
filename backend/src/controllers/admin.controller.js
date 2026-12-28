import { getAdminDashboardOverview } from "../services/admin.service.js";

export const getAdminDashboardOverviewController = async (req, res) => {
    try {
        const overview = await getAdminDashboardOverview();

        return res.status(200).json({
            success: true,
            data: overview,
        });
    } catch (error) {
        console.error("[getAdminDashboardOverview] Unexpected error:", {
            name: error?.name,
            code: error?.code,
        });

        return res.status(500).json({
            success: false,
            error: {
                code: "INTERNAL_SERVER_ERROR",
                message: "Unable to load admin overview metrics at this time.",
            },
        });
    }
};
