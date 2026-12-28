import { Router } from "express";
import { requireAuth } from "../middleware/auth.middleware.js";
import { requireRole } from "../middleware/rbac.middleware.js";
import {
    listAdminDoctorsController,
    getAdminDoctorDetailController,
    approveDoctorController,
    rejectDoctorController,
    getDoctorDocumentController,
} from "../controllers/adminDoctors.controller.js";

const router = Router();

router.use(requireAuth, requireRole("SUPER_ADMIN"));

router.get("/", listAdminDoctorsController);
router.get("/:doctorId", getAdminDoctorDetailController);
router.post("/:doctorId/approve", approveDoctorController);
router.post("/:doctorId/reject", rejectDoctorController);
router.get("/:doctorId/documents/:documentId", getDoctorDocumentController);

export default router;
