import type { Request, Response, NextFunction } from "express";
import { db } from "../config/db.js";

export interface AuthenticatedRequest extends Request {
  user?: {
    id: string;
    email: string;
    role: "customer" | "admin" | "tailor_staff";
  };
}

export async function requireAuth(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    res.status(401).json({ success: false, error: { message: "Unauthorized: Missing token" } });
    return;
  }

  const token = authHeader.split(" ")[1];
  try {
    const { data, error } = await db.auth.getUser(token);
    if (error || !data.user) {
      res.status(401).json({ success: false, error: { message: "Invalid or expired token" } });
      return;
    }

    const role = (data.user.user_metadata?.role as "admin" | "customer" | "tailor_staff") || "customer";

    req.user = {
      id: data.user.id,
      email: data.user.email || "",
      role,
    };
    next();
  } catch {
    res.status(401).json({ success: false, error: { message: "Authentication failure" } });
  }
}

export function requireAdmin(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): void {
  if (!req.user || req.user.role !== "admin") {
    res.status(403).json({ success: false, error: { message: "Forbidden: Admin access required" } });
    return;
  }
  next();
}
