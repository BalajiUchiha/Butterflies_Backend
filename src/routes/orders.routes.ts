import { Router } from "express";
import { OrdersService } from "../services/orders.service.js";
import { requireAuth, requireAdmin } from "../middlewares/auth.middleware.js";

export const ordersRouter = Router();

const p = (v: string | string[]): string => (Array.isArray(v) ? v[0] : v);

// ═══════════════════════════════════════════════════════════════════
//  AUTHENTICATED CUSTOMER ENDPOINTS
// ═══════════════════════════════════════════════════════════════════

ordersRouter.post("/orders", requireAuth, async (req, res, next) => {
  try {
    const customerId = (req as unknown as { user: { id: string } }).user.id;
    const order = await OrdersService.placeOrder(customerId, req.body as Parameters<typeof OrdersService.placeOrder>[1]);
    res.status(201).json({ success: true, data: order });
  } catch (err) { next(err); }
});

ordersRouter.get("/orders", requireAuth, async (req, res, next) => {
  try {
    const customerId = (req as unknown as { user: { id: string } }).user.id;
    const data = await OrdersService.getCustomerOrders(customerId);
    res.json({ success: true, data });
  } catch (err) { next(err); }
});

ordersRouter.get("/orders/:id", requireAuth, async (req, res, next) => {
  try {
    const customerId = (req as unknown as { user: { id: string } }).user.id;
    const data = await OrdersService.getCustomerOrderById(p(req.params.id), customerId);
    res.json({ success: true, data });
  } catch (err) { next(err); }
});

// ═══════════════════════════════════════════════════════════════════
//  ADMIN PROTECTED ENDPOINTS
// ═══════════════════════════════════════════════════════════════════

ordersRouter.get("/admin/orders", requireAuth, requireAdmin, async (req, res, next) => {
  try {
    const { stage, delivery_type } = req.query as { stage?: string; delivery_type?: string };
    const data = await OrdersService.getAllOrdersAdmin({ stage, delivery_type });
    res.json({ success: true, data });
  } catch (err) { next(err); }
});

ordersRouter.get("/admin/orders/:id", requireAuth, requireAdmin, async (req, res, next) => {
  try {
    const data = await OrdersService.getOrderByIdAdmin(p(req.params.id));
    res.json({ success: true, data });
  } catch (err) { next(err); }
});

// Advance order stage + audit event
ordersRouter.patch("/admin/orders/:id/stage", requireAuth, requireAdmin, async (req, res, next) => {
  try {
    const adminId = (req as unknown as { user: { id: string } }).user.id;
    const { stage, notes } = req.body as { stage: string; notes?: string };
    const data = await OrdersService.setOrderStageAdmin(p(req.params.id), stage, adminId, notes);
    res.json({ success: true, data });
  } catch (err) { next(err); }
});

// Create Blue Dart shipment record
ordersRouter.post("/admin/orders/:id/shipments", requireAuth, requireAdmin, async (req, res, next) => {
  try {
    const { courier, awb, service, expected_date } = req.body as {
      courier: string;
      awb: string;
      service?: string;
      expected_date?: string;
    };
    const data = await OrdersService.createShipmentAdmin(p(req.params.id), { courier, awb, service, expected_date });
    res.status(201).json({ success: true, data });
  } catch (err) { next(err); }
});
