import { Router } from "express";
import { CatalogueService } from "../services/catalogue.service.js";
import { requireAuth, requireAdmin } from "../middlewares/auth.middleware.js";
import { env } from "../config/env.js";
import { r2 } from "../config/r2.js";
import { PutObjectCommand } from "@aws-sdk/client-s3";
import { randomUUID } from "crypto";

export const catalogueRouter = Router();

// Helper to safely cast Express params (always string in practice)
const p = (v: string | string[]): string => (Array.isArray(v) ? v[0] : v);

// ═══════════════════════════════════════════════════════════════════
//  PUBLIC STOREFRONT ENDPOINTS (no auth required)
// ═══════════════════════════════════════════════════════════════════

catalogueRouter.get("/storefront/categories", async (_req, res, next) => {
  try {
    const data = await CatalogueService.getStorefrontCategories();
    res.json({ success: true, data });
  } catch (err) { next(err); }
});

catalogueRouter.get("/storefront/hero-banners", async (_req, res, next) => {
  try {
    const data = await CatalogueService.getStorefrontHeroBanners();
    res.json({ success: true, data });
  } catch (err) { next(err); }
});

catalogueRouter.get("/storefront/featured", async (_req, res, next) => {
  try {
    const data = await CatalogueService.getFeaturedProducts();
    res.json({ success: true, data });
  } catch (err) { next(err); }
});

catalogueRouter.get("/storefront/products", async (req, res, next) => {
  try {
    const { category, sub } = req.query as { category?: string; sub?: string };
    const data = await CatalogueService.getProductsBySub(category ?? "", sub ?? "");
    res.json({ success: true, data });
  } catch (err) { next(err); }
});

catalogueRouter.get("/storefront/products/:id", async (req, res, next) => {
  try {
    const product = await CatalogueService.getProductById(p(req.params.id));
    res.json({ success: true, data: product });
  } catch (err) { next(err); }
});

catalogueRouter.get("/storefront/products/:id/related", async (req, res, next) => {
  try {
    const { category } = req.query as { category?: string };
    const data = await CatalogueService.getRelatedProducts(category ?? "", p(req.params.id));
    res.json({ success: true, data });
  } catch (err) { next(err); }
});

catalogueRouter.get("/storefront/reels", async (_req, res, next) => {
  try {
    const data = await CatalogueService.getReels();
    res.json({ success: true, data });
  } catch (err) { next(err); }
});

catalogueRouter.get("/storefront/testimonials", async (_req, res, next) => {
  try {
    const data = await CatalogueService.getTestimonials();
    res.json({ success: true, data });
  } catch (err) { next(err); }
});

catalogueRouter.get("/storefront/settings", async (_req, res, next) => {
  try {
    const data = await CatalogueService.getStoreSettings();
    res.json({ success: true, data });
  } catch (err) { next(err); }
});

// ═══════════════════════════════════════════════════════════════════
//  ADMIN PROTECTED ENDPOINTS
// ═══════════════════════════════════════════════════════════════════

catalogueRouter.get("/admin/meta", requireAuth, requireAdmin, async (_req, res, next) => {
  try {
    const data = await CatalogueService.getAdminMeta();
    res.json({ success: true, data });
  } catch (err) { next(err); }
});

catalogueRouter.get("/admin/settings", requireAuth, requireAdmin, async (_req, res, next) => {
  try {
    const data = await CatalogueService.getStoreSettings();
    res.json({ success: true, data });
  } catch (err) { next(err); }
});

catalogueRouter.patch("/admin/settings", requireAuth, requireAdmin, async (req, res, next) => {
  try {
    const data = await CatalogueService.updateStoreSettings(req.body as Record<string, unknown>);
    res.json({ success: true, data });
  } catch (err) { next(err); }
});

catalogueRouter.get("/admin/products", requireAuth, requireAdmin, async (req, res, next) => {
  try {
    const { categorySlug, subSlug, search, lowStockOnly } = req.query as Record<string, string>;
    const data = await CatalogueService.getAllProductsAdmin({
      categorySlug,
      subSlug,
      search,
      lowStockOnly: lowStockOnly === "true",
    });
    res.json({ success: true, data });
  } catch (err) { next(err); }
});

catalogueRouter.post("/admin/products", requireAuth, requireAdmin, async (req, res, next) => {
  try {
    const data = await CatalogueService.createDraftProductAdmin(req.body as Record<string, unknown>);
    res.status(201).json({ success: true, data });
  } catch (err) { next(err); }
});

catalogueRouter.patch("/admin/products/:id", requireAuth, requireAdmin, async (req, res, next) => {
  try {
    const data = await CatalogueService.saveProductAdmin({ ...(req.body as Record<string, unknown>), id: p(req.params.id) });
    res.json({ success: true, data });
  } catch (err) { next(err); }
});

catalogueRouter.delete("/admin/products/:id", requireAuth, requireAdmin, async (req, res, next) => {
  try {
    await CatalogueService.deleteProductAdmin(p(req.params.id));
    res.json({ success: true, message: "Product deleted" });
  } catch (err) { next(err); }
});

catalogueRouter.patch("/admin/products/:id/variants/:variantId", requireAuth, requireAdmin, async (req, res, next) => {
  try {
    const { available } = req.body as { available: boolean };
    const data = await CatalogueService.toggleVariantAvailability(p(req.params.variantId), available);
    res.json({ success: true, data });
  } catch (err) { next(err); }
});

catalogueRouter.post("/admin/products/:id/images", requireAuth, requireAdmin, async (req, res, next) => {
  try {
    const { url, sort_order } = req.body as { url: string; sort_order: number };
    const data = await CatalogueService.insertProductImage(p(req.params.id), url, sort_order ?? 0);
    res.status(201).json({ success: true, data });
  } catch (err) { next(err); }
});

// ──── Cloudflare R2 Upload ────────────────────────────────────────────

catalogueRouter.post("/admin/upload/product-image", requireAuth, requireAdmin, async (req, res, next) => {
  try {
    const filename = `products/${randomUUID()}.jpg`;
    await r2.send(new PutObjectCommand({
      Bucket: env.R2_BUCKET,
      Key: filename,
      Body: req.body as Buffer,
      ContentType: (req.headers["content-type"] as string) ?? "image/jpeg",
    }));
    const url = `${env.R2_CDN_URL}/${filename}`;
    res.json({ success: true, url });
  } catch (err) { next(err); }
});

catalogueRouter.post("/customer/upload/request-media", requireAuth, async (req, res, next) => {
  try {
    const filename = `requests/${randomUUID()}`;
    await r2.send(new PutObjectCommand({
      Bucket: env.R2_BUCKET,
      Key: filename,
      Body: req.body as Buffer,
      ContentType: (req.headers["content-type"] as string) ?? "application/octet-stream",
    }));
    const url = `${env.R2_CDN_URL}/${filename}`;
    res.json({ success: true, url });
  } catch (err) { next(err); }
});

// ──── Admin Reels ─────────────────────────────────────────────────────

catalogueRouter.get("/admin/reels", requireAuth, requireAdmin, async (_req, res, next) => {
  try {
    const data = await CatalogueService.getAllReelsAdmin();
    res.json({ success: true, data });
  } catch (err) { next(err); }
});

catalogueRouter.post("/admin/reels", requireAuth, requireAdmin, async (req, res, next) => {
  try {
    const data = await CatalogueService.createReelAdmin(req.body as Record<string, unknown>);
    res.status(201).json({ success: true, data });
  } catch (err) { next(err); }
});

catalogueRouter.patch("/admin/reels/:id", requireAuth, requireAdmin, async (req, res, next) => {
  try {
    const data = await CatalogueService.updateReelAdmin(p(req.params.id), req.body as Record<string, unknown>);
    res.json({ success: true, data });
  } catch (err) { next(err); }
});

catalogueRouter.delete("/admin/reels/:id", requireAuth, requireAdmin, async (req, res, next) => {
  try {
    await CatalogueService.deleteReelAdmin(p(req.params.id));
    res.json({ success: true, message: "Reel deleted" });
  } catch (err) { next(err); }
});

catalogueRouter.post("/admin/reels/:id/products", requireAuth, requireAdmin, async (req, res, next) => {
  try {
    const { product_ids } = req.body as { product_ids: string[] };
    await CatalogueService.tagProductsToReel(p(req.params.id), product_ids);
    res.json({ success: true, message: "Products tagged to reel" });
  } catch (err) { next(err); }
});

// ──── Admin Featured Slots ────────────────────────────────────────────

catalogueRouter.get("/admin/featured", requireAuth, requireAdmin, async (_req, res, next) => {
  try {
    const data = await CatalogueService.getFeaturedSlots();
    res.json({ success: true, data });
  } catch (err) { next(err); }
});

catalogueRouter.post("/admin/featured", requireAuth, requireAdmin, async (req, res, next) => {
  try {
    const { product_ids } = req.body as { product_ids: string[] };
    await CatalogueService.setFeaturedProducts(product_ids);
    res.json({ success: true, message: "Featured slots updated" });
  } catch (err) { next(err); }
});
