import { Router } from "express";
import { requireAuth } from "../middleware/auth.middleware.js";
import { requireRole } from "../middleware/rbac.middleware.js";
import {
    getMyProfileController,
    updateMyProfileController,
} from "../controllers/patients.controller.js";

const router = Router();

router.use(requireAuth, requireRole("PATIENT"));

router.get("/me", getMyProfileController);
router.put("/me", updateMyProfileController);

export default router;
