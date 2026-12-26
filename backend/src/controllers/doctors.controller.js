import { updateDoctorProfileSchema } from "../validators/doctors.validators.js";
import {
    getDoctorRegistrationOptions,
    getMyDoctorProfile,
    updateMyDoctorProfile,
    DoctorServiceError,
} from "../services/doctors.service.js";

export const getRegistrationOptionsController = async (req, res) => {
    try {
        const options = await getDoctorRegistrationOptions();
        return res.status(200).json({
            success: true,
            data: options,
        });
    } catch (error) {
        console.error("[getRegistrationOptions] Unexpected error:", {
            name: error?.name,
            code: error?.code,
        });
        return res.status(500).json({
            success: false,
            error: {
                code: "INTERNAL_SERVER_ERROR",
                message: "Unable to load registration options at this time.",
            },
        });
    }
};

export const getMyDoctorProfileController = async (req, res) => {
    try {
        const profile = await getMyDoctorProfile(req.user.id);

        return res.status(200).json({
            success: true,
            data: { profile },
        });
    } catch (error) {
        if (error instanceof DoctorServiceError) {
            return res.status(error.statusCode).json({
                success: false,
                error: {
                    code: error.code,
                    message: error.message,
                },
            });
        }

        console.error("[getMyDoctorProfile] Unexpected error:", {
            name: error?.name,
            code: error?.code,
        });

        return res.status(500).json({
            success: false,
            error: {
                code: "INTERNAL_SERVER_ERROR",
                message: "Unable to fetch doctor profile at this time.",
            },
        });
    }
};

export const updateMyDoctorProfileController = async (req, res) => {
    const parsed = updateDoctorProfileSchema.safeParse(req.body);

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
        const profile = await updateMyDoctorProfile(req.user.id, parsed.data);

        return res.status(200).json({
            success: true,
            message: "Doctor profile updated successfully.",
            data: { profile },
        });
    } catch (error) {
        if (error instanceof DoctorServiceError) {
            return res.status(error.statusCode).json({
                success: false,
                error: {
                    code: error.code,
                    message: error.message,
                },
            });
        }

        console.error("[updateMyDoctorProfile] Unexpected error:", {
            name: error?.name,
            code: error?.code,
        });

        return res.status(500).json({
            success: false,
            error: {
                code: "INTERNAL_SERVER_ERROR",
                message: "Unable to update doctor profile at this time.",
            },
        });
    }
};
