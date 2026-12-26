import { updatePatientProfileSchema } from "../validators/patients.validators.js";
import {
    getMyPatientProfile,
    updateMyPatientProfile,
    PatientServiceError,
} from "../services/patients.service.js";

export const getMyProfileController = async (req, res) => {
    try {
        const profile = await getMyPatientProfile(req.user.id);

        return res.status(200).json({
            success: true,
            data: { profile },
        });
    } catch (error) {
        if (error instanceof PatientServiceError) {
            return res.status(error.statusCode).json({
                success: false,
                error: {
                    code: error.code,
                    message: error.message,
                },
            });
        }

        console.error("[getMyPatientProfile] Unexpected error:", {
            name: error?.name,
            code: error?.code,
        });

        return res.status(500).json({
            success: false,
            error: {
                code: "INTERNAL_SERVER_ERROR",
                message: "Unable to fetch patient profile at this time.",
            },
        });
    }
};

export const updateMyProfileController = async (req, res) => {
    const parsed = updatePatientProfileSchema.safeParse(req.body);

    if (!parsed.success) {
        return res.status(400).json({
            success: false,
            error: {
                code: "VALIDATION_ERROR",
                message: "Validation failed",
                details: parsed.error.issues.map((issue) => ({
                    field: issue.path.join(".") || "body",
                    message: issue.message,
                })),
            },
        });
    }

    try {
        const profile = await updateMyPatientProfile(req.user.id, parsed.data);

        return res.status(200).json({
            success: true,
            message: "Patient profile updated successfully.",
            data: { profile },
        });
    } catch (error) {
        if (error instanceof PatientServiceError) {
            return res.status(error.statusCode).json({
                success: false,
                error: {
                    code: error.code,
                    message: error.message,
                },
            });
        }

        console.error("[updateMyPatientProfile] Unexpected error:", {
            name: error?.name,
            code: error?.code,
        });

        return res.status(500).json({
            success: false,
            error: {
                code: "INTERNAL_SERVER_ERROR",
                message: "Unable to update patient profile at this time.",
            },
        });
    }
};
