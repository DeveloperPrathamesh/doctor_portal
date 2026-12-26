import { Router } from "express";
import { requireAuth } from "../middleware/auth.middleware.js";
import { requireRole } from "../middleware/rbac.middleware.js";
import {
    getRegistrationOptionsController,
    getMyDoctorProfileController,
    updateMyDoctorProfileController,
} from "../controllers/doctors.controller.js";

const router = Router();

// Public dropdown options for doctor registration (non-PII distinct values)
router.get("/registration-options", getRegistrationOptionsController);

router.use(requireAuth, requireRole("DOCTOR"));

router.get("/me", getMyDoctorProfileController);
router.put("/me", updateMyDoctorProfileController);

export default router;
