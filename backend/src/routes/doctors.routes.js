import { Router } from "express";
import { requireAuth } from "../middleware/auth.middleware.js";
import { requireRole } from "../middleware/rbac.middleware.js";
import {
    getRegistrationOptionsController,
    getActiveSpecialtiesController,
    getMyDoctorProfileController,
    updateMyDoctorProfileController,
    listMyDocumentsController,
    uploadMyDocumentController,
    downloadMyDocumentController,
    submitMyApplicationController,
    getMyApplicationStatusController,
} from "../controllers/doctors.controller.js";
import { uploadSingleDocument } from "../middleware/upload.middleware.js";

const router = Router();

// Public dropdown options for doctor registration & specialties (non-PII catalog values)
router.get("/registration-options", getRegistrationOptionsController);
router.get("/specialties", getActiveSpecialtiesController);

router.use(requireAuth, requireRole("DOCTOR"));

router.get("/me", getMyDoctorProfileController);
router.put("/me", updateMyDoctorProfileController);
router.get("/me/documents", listMyDocumentsController);
router.post("/me/documents", uploadSingleDocument, uploadMyDocumentController);
router.get("/me/documents/:documentId", downloadMyDocumentController);
router.post("/me/submit", submitMyApplicationController);
router.get("/me/application-status", getMyApplicationStatusController);

export default router;
