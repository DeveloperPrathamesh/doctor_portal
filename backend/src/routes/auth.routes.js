import { Router } from "express";
import {
    registerPatientController,
    registerDoctorController,
    loginController,
    refreshController,
    logoutController,
    meController,
    sendOtpController,
    verifyOtpController,
} from "../controllers/auth.controller.js";
import { requireAuth } from "../middleware/auth.middleware.js";
import {
    loginRateLimiter,
    otpSendRateLimiter,
    otpVerifyRateLimiter,
} from "../middleware/rateLimit.middleware.js";

const router = Router();

router.post("/register/patient", registerPatientController);
router.post("/register/doctor", registerDoctorController);
router.post("/otp/send", otpSendRateLimiter, sendOtpController);
router.post("/otp/verify", otpVerifyRateLimiter, verifyOtpController);
router.post("/login", loginRateLimiter, loginController);
router.post("/refresh", refreshController);
router.post("/logout", logoutController);
router.get("/me", requireAuth, meController);

export default router;
