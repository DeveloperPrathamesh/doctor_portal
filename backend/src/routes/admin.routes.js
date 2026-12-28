import { Router } from "express";
import { requireAuth } from "../middleware/auth.middleware.js";
import { requireRole } from "../middleware/rbac.middleware.js";
import { getAdminDashboardOverviewController } from "../controllers/admin.controller.js";

const router = Router();

router.use(requireAuth, requireRole("SUPER_ADMIN"));

router.get("/dashboard/overview", getAdminDashboardOverviewController);

export default router;
