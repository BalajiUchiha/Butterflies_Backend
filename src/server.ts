import express from "express";
import cors from "cors";
import helmet from "helmet";
import { errorHandler } from "./middlewares/error.middleware.js";
import { catalogueRouter } from "./routes/catalogue.routes.js";
import requestsRouter from "./routes/requests.routes.js";
import { ordersRouter } from "./routes/orders.routes.js";
import { marketingRouter } from "./routes/marketing.routes.js";
import { customerRouter } from "./routes/customer.routes.js";
import { dashboardRouter } from "./routes/dashboard.routes.js";
import { paymentsRouter } from "./routes/payments.routes.js";
import { env } from "./config/env.js";

const app = express();

// ── Security & Parsing ────────────────────────────────────────────────
app.use(helmet());
app.use(cors({
  origin: [
    "http://localhost:5173",   // Customer SPA dev
    "http://localhost:5174",   // Admin SPA dev
    "https://butterfliestailoring.com",
    "https://admin.butterfliestailoring.com",
  ],
  credentials: true,
}));
app.use(express.json({ limit: "10mb" }));
app.use(express.raw({ type: "image/*", limit: "20mb" })); // For R2 binary uploads

// ── Health Check ──────────────────────────────────────────────────────
app.get("/api/v1/health", (_req, res) => {
  res.json({
    status: "ok",
    service: "Butterflies Tailoring API Server",
    timestamp: new Date().toISOString(),
    env: env.NODE_ENV,
  });
});

// ── API Routes ────────────────────────────────────────────────────────
// Prefix all routes with /api/v1
app.use("/api/v1", catalogueRouter);    // Storefront + Admin Catalogue + Reels + Featured
app.use("/api/v1", requestsRouter);     // Custom design requests (customer + admin)
app.use("/api/v1", ordersRouter);       // Orders (customer + admin)
app.use("/api/v1", marketingRouter);    // WhatsApp campaigns (admin)
app.use("/api/v1", customerRouter);     // Customer profile + addresses + reviews
app.use("/api/v1", dashboardRouter);    // Admin dashboard + profile
app.use("/api/v1", paymentsRouter);     // Razorpay payments

// ── 404 Catch-All (must come after all routes, before error handler) ──
app.use((_req, res, next) => {
  if (res.headersSent) return next();
  res.status(404).json({ success: false, message: "Route not found" });
});

// ── Global Error Handler ──────────────────────────────────────────────
app.use(errorHandler);

// ── Start Server ──────────────────────────────────────────────────────
const PORT = Number(env.PORT);
app.listen(PORT, () => {
  console.log(`\n🦋 Butterflies Tailoring API Server running on http://localhost:${PORT}`);
  console.log(`   Environment : ${env.NODE_ENV}`);
  console.log(`   Health Check: http://localhost:${PORT}/api/v1/health\n`);
});

export default app;
