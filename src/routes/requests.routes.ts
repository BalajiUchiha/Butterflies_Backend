import { Router } from "express";
import { RequestsController } from "../controllers/requests.controller.js";
import { requireAuth, requireAdmin } from "../middlewares/auth.middleware.js";

const router = Router();

// Customer Request Routes
router.post("/requests", requireAuth, RequestsController.submitCustomRequest);
router.get("/requests", requireAuth, RequestsController.getCustomerRequests);
router.get("/requests/:id", requireAuth, RequestsController.getRequestById);

// Admin Management Routes
router.get("/admin/requests", requireAuth, requireAdmin, RequestsController.getAllRequestsAdmin);
router.post("/admin/requests/:id/quote", requireAuth, requireAdmin, RequestsController.submitQuoteAdmin);
router.post("/admin/requests/:id/convert", requireAuth, requireAdmin, RequestsController.convertToOrderAdmin);

export default router;
