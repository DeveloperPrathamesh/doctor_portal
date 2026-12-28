import {
    updateDoctorProfileSchema,
    uploadDoctorDocumentSchema,
    documentIdParamSchema,
} from "../validators/doctors.validators.js";
import {
    getDoctorRegistrationOptions,
    getActiveSpecialties,
    getMyDoctorProfile,
    updateMyDoctorProfile,
    getMyDoctorDocuments,
    uploadMyDoctorDocument,
    getMyDoctorDocumentDownload,
    submitMyDoctorApplication,
    getMyDoctorApplicationStatus,
    DoctorServiceError,
} from "../services/doctors.service.js";
import { sanitizeOriginalFilename } from "../services/storage.service.js";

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

export const getActiveSpecialtiesController = async (req, res) => {
    try {
        const specialties = await getActiveSpecialties();
        return res.status(200).json({
            success: true,
            data: { specialties },
        });
    } catch (error) {
        console.error("[getActiveSpecialties] Unexpected error:", {
            name: error?.name,
            code: error?.code,
        });
        return res.status(500).json({
            success: false,
            error: {
                code: "INTERNAL_SERVER_ERROR",
                message: "Unable to load specialties at this time.",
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

export const listMyDocumentsController = async (req, res) => {
    try {
        const documents = await getMyDoctorDocuments(req.user.id);
        return res.status(200).json({
            success: true,
            data: { documents },
        });
    } catch (error) {
        if (error instanceof DoctorServiceError) {
            return res.status(error.statusCode).json({
                success: false,
                error: { code: error.code, message: error.message },
            });
        }
        console.error("[listMyDocuments] Unexpected error:", { name: error?.name, code: error?.code });
        return res.status(500).json({
            success: false,
            error: { code: "INTERNAL_SERVER_ERROR", message: "Unable to load documents." },
        });
    }
};

export const uploadMyDocumentController = async (req, res) => {
    const parsed = uploadDoctorDocumentSchema.safeParse(req.body);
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
        const document = await uploadMyDoctorDocument({
            userId: req.user.id,
            file: req.file,
            documentType: parsed.data.documentType,
            documentLabel: parsed.data.documentLabel,
        });

        return res.status(201).json({
            success: true,
            message: "Verification document uploaded successfully.",
            data: { document },
        });
    } catch (error) {
        if (error instanceof DoctorServiceError) {
            return res.status(error.statusCode).json({
                success: false,
                error: { code: error.code, message: error.message },
            });
        }
        console.error("[uploadMyDocument] Unexpected error:", { name: error?.name, code: error?.code });
        return res.status(500).json({
            success: false,
            error: { code: "INTERNAL_SERVER_ERROR", message: "Unable to upload document." },
        });
    }
};

export const downloadMyDocumentController = async (req, res) => {
    const idParsed = documentIdParamSchema.safeParse(req.params.documentId);
    if (!idParsed.success) {
        return res.status(400).json({
            success: false,
            error: { code: "VALIDATION_ERROR", message: "Invalid document ID." },
        });
    }

    try {
        const { stream, size, mimeType, originalFileName } = await getMyDoctorDocumentDownload({
            userId: req.user.id,
            documentId: idParsed.data,
        });

        const safeName = sanitizeOriginalFilename(originalFileName);
        res.setHeader("Content-Type", mimeType);
        res.setHeader("Content-Length", String(size));
        res.setHeader("Content-Disposition", `attachment; filename="${safeName}"`);
        res.setHeader("X-Content-Type-Options", "nosniff");
        stream.on("error", () => {
            if (!res.headersSent) {
                res.status(500).end();
            } else {
                res.end();
            }
        });
        return stream.pipe(res);
    } catch (error) {
        if (error instanceof DoctorServiceError) {
            return res.status(error.statusCode).json({
                success: false,
                error: { code: error.code, message: error.message },
            });
        }
        console.error("[downloadMyDocument] Unexpected error:", { name: error?.name, code: error?.code });
        return res.status(500).json({
            success: false,
            error: { code: "INTERNAL_SERVER_ERROR", message: "Unable to retrieve document." },
        });
    }
};

export const submitMyApplicationController = async (req, res) => {
    try {
        const result = await submitMyDoctorApplication(req.user.id);
        return res.status(200).json({
            success: true,
            message: "Application submitted for review successfully.",
            data: result,
        });
    } catch (error) {
        if (error instanceof DoctorServiceError) {
            return res.status(error.statusCode).json({
                success: false,
                error: {
                    code: error.code,
                    message: error.message,
                    ...(error.details ? { details: error.details } : {}),
                },
            });
        }
        console.error("[submitMyApplication] Unexpected error:", {
            name: error?.name,
            code: error?.code,
        });
        return res.status(500).json({
            success: false,
            error: {
                code: "INTERNAL_SERVER_ERROR",
                message: "Unable to submit application at this time.",
            },
        });
    }
};

export const getMyApplicationStatusController = async (req, res) => {
    try {
        const status = await getMyDoctorApplicationStatus(req.user.id);
        return res.status(200).json({
            success: true,
            data: { application: status },
        });
    } catch (error) {
        if (error instanceof DoctorServiceError) {
            return res.status(error.statusCode).json({
                success: false,
                error: { code: error.code, message: error.message },
            });
        }
        console.error("[getMyApplicationStatus] Unexpected error:", {
            name: error?.name,
            code: error?.code,
        });
        return res.status(500).json({
            success: false,
            error: {
                code: "INTERNAL_SERVER_ERROR",
                message: "Unable to load application status.",
            },
        });
    }
};
