import express from "express";
import cors from "cors";
import helmet from "helmet";
import cookieParser from "cookie-parser";
import authRoutes from "./routes/auth.routes.js";
import patientsRoutes from "./routes/patients.routes.js";
import doctorsRoutes from "./routes/doctors.routes.js";
import adminRoutes from "./routes/admin.routes.js";
import adminDoctorsRoutes from "./routes/adminDoctors.routes.js";

const app = express();

// Configure proxy trust explicitly; never blindly trust arbitrary X-Forwarded-For headers.
// Set TRUST_PROXY=1 (hop count) or TRUST_PROXY=loopback only behind a known reverse proxy.
const rawTrustProxy = process.env.TRUST_PROXY;
if (rawTrustProxy && rawTrustProxy !== "false") {
    app.set("trust proxy", /^\d+$/.test(rawTrustProxy) ? Number(rawTrustProxy) : rawTrustProxy);
} else {
    app.set("trust proxy", false);
}

app.use(helmet());

app.use(cors({
    origin: process.env.CORS_ORIGIN,
    credentials: true,
}));

app.use(express.json({ limit: "1mb" }));
app.use(express.urlencoded({ extended: true }));
app.use(cookieParser());

app.get("/api/health", (req, res) => {
    res.status(200).json({
        success: true,
        message: "HealthBridge API is running",
        timestamp: new Date().toISOString(),
    });
});

app.use("/api/v1/auth", authRoutes);
app.use("/api/v1/patients", patientsRoutes);
app.use("/api/v1/doctors", doctorsRoutes);
app.use("/api/v1/admin", adminRoutes);
app.use("/api/v1/admin/doctors", adminDoctorsRoutes);

app.use((err, req, res, next) => {
    if (err instanceof SyntaxError && err.status === 400 && "body" in err) {
        return res.status(400).json({
            success: false,
            error: {
                code: "INVALID_JSON",
                message: "Request body contains invalid JSON.",
            },
        });
    }
    return next(err);
});

export default app;