import fs from "fs";
import fsp from "fs/promises";
import path from "path";
import crypto from "crypto";
import { fileURLToPath } from "url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const DEFAULT_STORAGE_ROOT = path.resolve(__dirname, "../../private_storage/doctor_documents");

const ALLOWED_SIGNATURES = [
    {
        mime: "application/pdf",
        extensions: [".pdf"],
        matches: (buf) =>
            buf.length >= 5 &&
            buf[0] === 0x25 && // %
            buf[1] === 0x50 && // P
            buf[2] === 0x44 && // D
            buf[3] === 0x46 && // F
            buf[4] === 0x2d,   // -
        canonicalExt: ".pdf",
    },
    {
        mime: "image/jpeg",
        extensions: [".jpg", ".jpeg"],
        matches: (buf) =>
            buf.length >= 3 &&
            buf[0] === 0xff &&
            buf[1] === 0xd8 &&
            buf[2] === 0xff,
        canonicalExt: ".jpg",
    },
    {
        mime: "image/png",
        extensions: [".png"],
        matches: (buf) =>
            buf.length >= 8 &&
            buf[0] === 0x89 &&
            buf[1] === 0x50 &&
            buf[2] === 0x4e &&
            buf[3] === 0x47 &&
            buf[4] === 0x0d &&
            buf[5] === 0x0a &&
            buf[6] === 0x1a &&
            buf[7] === 0x0a,
        canonicalExt: ".png",
    },
];

export const getStorageRoot = () => {
    const configured = process.env.PRIVATE_STORAGE_DIR?.trim();
    return configured ? path.resolve(configured) : DEFAULT_STORAGE_ROOT;
};

export const ensureStorageDir = async () => {
    const root = getStorageRoot();
    await fsp.mkdir(root, { recursive: true });
    return root;
};

export const resolveSafeStoragePath = (storageKey) => {
    if (typeof storageKey !== "string" || !storageKey.trim()) {
        throw new Error("INVALID_STORAGE_KEY");
    }

    // Strict allowlist: UUID/safe filename with no separators or traversal tokens
    if (
        storageKey.includes("\0") ||
        storageKey.includes("/") ||
        storageKey.includes("\\") ||
        storageKey.includes("..") ||
        !/^[a-zA-Z0-9._-]+$/.test(storageKey)
    ) {
        throw new Error("INVALID_STORAGE_KEY");
    }

    const root = getStorageRoot();
    const resolved = path.resolve(root, storageKey);
    const rootWithSep = root.endsWith(path.sep) ? root : `${root}${path.sep}`;

    if (!resolved.startsWith(rootWithSep)) {
        throw new Error("PATH_TRAVERSAL_BLOCKED");
    }

    return resolved;
};

export const sanitizeOriginalFilename = (rawName) => {
    const base = path.basename(String(rawName || "document")).replace(/[\r\n\0"\\]/g, "_").trim();
    if (!base) return "document";
    return base.slice(0, 255);
};

export const validateUploadedFile = (file) => {
    if (!file || !Buffer.isBuffer(file.buffer) || file.buffer.length === 0) {
        return { ok: false, code: "EMPTY_FILE", message: "Uploaded file is empty or missing." };
    }

    const originalName = String(file.originalname || "");
    if (
        originalName.includes("\0") ||
        originalName.includes("..") ||
        originalName.includes("/") ||
        originalName.includes("\\")
    ) {
        return { ok: false, code: "INVALID_FILENAME", message: "Invalid filename." };
    }

    const ext = path.extname(originalName).toLowerCase();
    const declaredMime = String(file.mimetype || "").toLowerCase().trim();

    const detected = ALLOWED_SIGNATURES.find((sig) => sig.matches(file.buffer));
    if (!detected) {
        return {
            ok: false,
            code: "INVALID_FILE_SIGNATURE",
            message: "File content is not a valid PDF, JPEG, or PNG document.",
        };
    }

    if (!detected.extensions.includes(ext)) {
        return {
            ok: false,
            code: "INVALID_FILE_EXTENSION",
            message: `File extension '${ext || "none"}' does not match detected file type.`,
        };
    }

    if (declaredMime !== detected.mime) {
        return {
            ok: false,
            code: "MIME_SIGNATURE_MISMATCH",
            message: "Declared file MIME type does not match actual file content.",
        };
    }

    return {
        ok: true,
        mimeType: detected.mime,
        extension: detected.canonicalExt,
        safeOriginalName: sanitizeOriginalFilename(originalName),
    };
};

export const savePrivateDocument = async (buffer, extension) => {
    await ensureStorageDir();
    const storageKey = `${crypto.randomUUID()}${extension}`;
    const targetPath = resolveSafeStoragePath(storageKey);
    const checksumSha256 = crypto.createHash("sha256").update(buffer).digest("hex");

    await fsp.writeFile(targetPath, buffer, { flag: "wx" });

    return {
        storageKey,
        checksumSha256,
        fileSizeBytes: buffer.length,
    };
};

export const deletePrivateDocument = async (storageKey) => {
    try {
        const targetPath = resolveSafeStoragePath(storageKey);
        await fsp.unlink(targetPath);
    } catch (err) {
        if (err?.code !== "ENOENT") {
            console.error("[storage] Failed to clean up file:", { code: err?.code });
        }
    }
};

export const openPrivateDocumentStream = async (storageKey) => {
    const targetPath = resolveSafeStoragePath(storageKey);
    const stat = await fsp.stat(targetPath);
    if (!stat.isFile()) {
        const err = new Error("NOT_A_FILE");
        err.code = "ENOENT";
        throw err;
    }
    return {
        stream: fs.createReadStream(targetPath),
        size: stat.size,
    };
};
