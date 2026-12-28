import {
    positiveIntParamSchema,
    listDoctorsQuerySchema,
    approveDoctorSchema,
    rejectDoctorSchema,
} from "../validators/adminDoctors.validators.js";
import {
    getAdminDoctorList,
    getAdminDoctorDetail,
    reviewDoctorApplication,
    getDoctorDocumentForReview,
    AdminDoctorServiceError,
} from "../services/adminDoctors.service.js";
import { sanitizeOriginalFilename } from "../services/storage.service.js";

const handleValidationError = (res, zodError) =>
    res.status(400).json({
        success: false,
        error: {
            code: "VALIDATION_ERROR",
            message: "Validation failed",
            details: zodError.issues.map((issue) => ({
                field: issue.path.join(".") || "request",
                message: issue.message,
            })),
        },
    });

const handleServiceError = (res, error, logTag) => {
    if (error instanceof AdminDoctorServiceError) {
        return res.status(error.statusCode).json({
            success: false,
            error: {
                code: error.code,
                message: error.message,
            },
        });
    }

    console.error(`[${logTag}] Unexpected error:`, {
        name: error?.name,
        code: error?.code,
    });

    return res.status(500).json({
        success: false,
        error: {
            code: "INTERNAL_SERVER_ERROR",
            message: "Unable to process doctor verification request.",
        },
    });
};

export const listAdminDoctorsController = async (req, res) => {
    const parsed = listDoctorsQuerySchema.safeParse(req.query);
    if (!parsed.success) return handleValidationError(res, parsed.error);

    try {
        const data = await getAdminDoctorList(parsed.data);
        return res.status(200).json({ success: true, data });
    } catch (error) {
        return handleServiceError(res, error, "listAdminDoctors");
    }
};

export const getAdminDoctorDetailController = async (req, res) => {
    const idParsed = positiveIntParamSchema.safeParse(req.params.doctorId);
    if (!idParsed.success) return handleValidationError(res, idParsed.error);

    try {
        const doctor = await getAdminDoctorDetail(idParsed.data);
        return res.status(200).json({ success: true, data: { doctor } });
    } catch (error) {
        return handleServiceError(res, error, "getAdminDoctorDetail");
    }
};

export const approveDoctorController = async (req, res) => {
    const idParsed = positiveIntParamSchema.safeParse(req.params.doctorId);
    if (!idParsed.success) return handleValidationError(res, idParsed.error);

    const bodyParsed = approveDoctorSchema.safeParse(req.body || {});
    if (!bodyParsed.success) return handleValidationError(res, bodyParsed.error);

    try {
        const result = await reviewDoctorApplication({
            doctorProfileId: idParsed.data,
            adminUserId: req.user.id,
            decision: "APPROVE",
            reviewNotes: bodyParsed.data.reviewNotes,
            internalNotes: bodyParsed.data.internalNotes,
        });

        return res.status(200).json({
            success: true,
            message: "Doctor application approved.",
            data: result,
        });
    } catch (error) {
        return handleServiceError(res, error, "approveDoctor");
    }
};

export const rejectDoctorController = async (req, res) => {
    const idParsed = positiveIntParamSchema.safeParse(req.params.doctorId);
    if (!idParsed.success) return handleValidationError(res, idParsed.error);

    const bodyParsed = rejectDoctorSchema.safeParse(req.body || {});
    if (!bodyParsed.success) return handleValidationError(res, bodyParsed.error);

    try {
        const result = await reviewDoctorApplication({
            doctorProfileId: idParsed.data,
            adminUserId: req.user.id,
            decision: "REJECT",
            reviewNotes: bodyParsed.data.reason,
            internalNotes: bodyParsed.data.internalNotes,
        });

        return res.status(200).json({
            success: true,
            message: "Doctor application rejected.",
            data: result,
        });
    } catch (error) {
        return handleServiceError(res, error, "rejectDoctor");
    }
};

export const getDoctorDocumentController = async (req, res) => {
    const doctorIdParsed = positiveIntParamSchema.safeParse(req.params.doctorId);
    if (!doctorIdParsed.success) return handleValidationError(res, doctorIdParsed.error);

    const documentIdParsed = positiveIntParamSchema.safeParse(req.params.documentId);
    if (!documentIdParsed.success) return handleValidationError(res, documentIdParsed.error);

    try {
        const { stream, size, mimeType, originalFileName } = await getDoctorDocumentForReview({
            doctorProfileId: doctorIdParsed.data,
            documentId: documentIdParsed.data,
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
        return handleServiceError(res, error, "getDoctorDocument");
    }
};
