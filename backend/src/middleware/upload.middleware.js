import multer from "multer";

export const getMaxDocumentSizeBytes = () => {
    const configured = Number(process.env.MAX_DOCUMENT_SIZE_BYTES);
    return Number.isInteger(configured) && configured > 0
        ? configured
        : 5 * 1024 * 1024; // 5 MB default
};

const upload = multer({
    storage: multer.memoryStorage(),
    limits: {
        fileSize: getMaxDocumentSizeBytes(),
        files: 1,
    },
});

export const uploadSingleDocument = (req, res, next) => {
    upload.single("file")(req, res, (err) => {
        if (!err) return next();

        if (err instanceof multer.MulterError) {
            if (err.code === "LIMIT_FILE_SIZE") {
                const maxMb = (getMaxDocumentSizeBytes() / (1024 * 1024)).toFixed(1).replace(/\.0$/, "");
                return res.status(413).json({
                    success: false,
                    error: {
                        code: "FILE_TOO_LARGE",
                        message: `File size exceeds the maximum limit of ${maxMb} MB.`,
                    },
                });
            }
            return res.status(400).json({
                success: false,
                error: {
                    code: "UPLOAD_ERROR",
                    message: "Invalid file upload request.",
                },
            });
        }

        return res.status(400).json({
            success: false,
            error: {
                code: "UPLOAD_ERROR",
                message: "Unable to process uploaded file.",
            },
        });
    });
};
