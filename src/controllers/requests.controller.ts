import type { Response, NextFunction } from "express";
import type { AuthenticatedRequest } from "../middlewares/auth.middleware.js";
import { RequestsService } from "../services/requests.service.js";

export class RequestsController {
  static async submitCustomRequest(req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      const customerId = req.user?.id || "guest-customer";
      const data = await RequestsService.submitCustomRequest(customerId, req.body);
      res.status(201).json({ success: true, data });
    } catch (err) {
      next(err);
    }
  }

  static async getCustomerRequests(req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      const customerId = req.user?.id || "guest-customer";
      const data = await RequestsService.getCustomerRequests(customerId);
      res.json({ success: true, data });
    } catch (err) {
      next(err);
    }
  }

  static async getRequestById(req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      const id = String(req.params.id);
      const data = await RequestsService.getRequestById(id);
      res.json({ success: true, data });
    } catch (err) {
      next(err);
    }
  }

  static async getAllRequestsAdmin(_req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      const data = await RequestsService.getAllRequestsAdmin();
      res.json({ success: true, data });
    } catch (err) {
      next(err);
    }
  }

  static async submitQuoteAdmin(req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      const id = String(req.params.id);
      const { quote_amount, estimated_days } = req.body;
      const data = await RequestsService.submitQuoteAdmin(id, Number(quote_amount), Number(estimated_days));
      res.json({ success: true, data });
    } catch (err) {
      next(err);
    }
  }

  static async convertToOrderAdmin(req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      const id = String(req.params.id);
      const adminUserId = req.user?.id || "admin-user";
      const data = await RequestsService.convertToOrder(id, adminUserId);
      res.json({ success: true, data });
    } catch (err) {
      next(err);
    }
  }
}
