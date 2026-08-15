import { db } from "../config/db.js";

// ──────────────────────────────────────────────────────────────────────
// Fallback data served when Supabase is not yet seeded / unreachable
// ──────────────────────────────────────────────────────────────────────
const fallbackCategories = [
  {
    id: "blouse",
    name: "Designer Blouses",
    blurb: "1-hour express stitching available for bridal, aari work, and party blouses.",
    image: "https://images.unsplash.com/photo-1610030469983-98e550d6193c?w=900&auto=format&fit=crop&q=80",
    subs: [
      { id: "bridal-aari", name: "Bridal Aari Work", blurb: "Intricate zardosi, thread work & stone embellishments" },
      { id: "pattu-heavy", name: "Pattu Saree Blouses", blurb: "Traditional borders with modern back neck cuts" },
    ],
  },
  {
    id: "lehenga",
    name: "Bridal Lehengas",
    blurb: "Custom designed lehengas with hand-embroidered dupattas.",
    image: "https://images.unsplash.com/photo-1583391733956-3750e0ff4e8b?w=900&auto=format&fit=crop&q=80",
    subs: [
      { id: "velvet-bridal", name: "Velvet Bridal", blurb: "Royal velvet skirts with intricate zardosi" },
      { id: "silk-pastels", name: "Pastel Silk", blurb: "Modern pastel tones for sangeet & reception" },
    ],
  },
];

const fallbackProducts = [
  {
    id: "blouse-aari-1",
    name: "Royal Peacock Zardosi Aari Blouse",
    base_price: 3499,
    price: 3499,
    mrp: 4999,
    image: "https://images.unsplash.com/photo-1610030469983-98e550d6193c?w=900&auto=format&fit=crop&q=80",
    images: ["https://images.unsplash.com/photo-1610030469983-98e550d6193c?w=900&auto=format&fit=crop&q=80"],
    category: "blouse",
    sub: "bridal-aari",
    delivery_charge: 0,
    sold_out: false,
    is_active: true,
    description: "Hand-crafted peacock motif in antique gold zardosi and pearls on deep magenta velvet silk.",
  },
  {
    id: "lehenga-velvet-1",
    name: "Maharani Royal Crimson Velvet Lehenga",
    base_price: 18999,
    price: 18999,
    mrp: 24999,
    image: "https://images.unsplash.com/photo-1583391733956-3750e0ff4e8b?w=900&auto=format&fit=crop&q=80",
    images: ["https://images.unsplash.com/photo-1583391733956-3750e0ff4e8b?w=900&auto=format&fit=crop&q=80"],
    category: "lehenga",
    sub: "velvet-bridal",
    delivery_charge: 0,
    sold_out: false,
    is_active: true,
    description: "Heavy velvet skirt with 16 panels of zardosi work and double net dupattas.",
  },
];

const fallbackHeroBanners = [
  {
    id: "hb-1",
    eyebrow: "Coimbatore's Fastest Boutique",
    headline: "Express 1-Hour Blouse Stitching",
    subtext: "Walk in with your saree fabric, walk out with a perfectly fitted designer blouse in 60 minutes.",
    image_url: "https://images.unsplash.com/photo-1610030469983-98e550d6193c?w=1920&auto=format&fit=crop&q=80",
    cta_label: "WhatsApp Studio Direct",
    cta_link: "https://wa.me/919876543210",
    is_active: true,
    position: 0,
  },
];

const fallbackReels = [
  {
    id: "r1",
    title: "Peacock Zardosi Stitching Process",
    video_url: "https://assets.mixkit.co/videos/preview/mixkit-fashion-model-in-a-pink-dress-41334-large.mp4",
    poster_url: "https://images.unsplash.com/photo-1610030469983-98e550d6193c?w=900&auto=format&fit=crop&q=80",
    is_active: true,
    position: 0,
    products: [fallbackProducts[0]],
  },
];

const fallbackTestimonials = [
  {
    id: "rev-1",
    name: "Ananya Ramesh",
    initials: "AR",
    rating: 5,
    quote: "Stitched my bridal blouse in just 1 hour! Perfect fit without a single alteration.",
    is_active: true,
    position: 0,
  },
  {
    id: "rev-2",
    name: "Deepika Suresh",
    initials: "DS",
    rating: 5,
    quote: "The quality of aari work is unmatched. My lehenga looked like it came from a Mumbai designer!",
    is_active: true,
    position: 1,
  },
];

export class CatalogueRepository {
  // ──── Storefront Public Queries ──────────────────────────────────────

  static async getCategories() {
    try {
      const { data, error } = await db
        .from("categories")
        .select("*, sub_categories(*)")
        .order("position", { ascending: true });
      if (error || !data || data.length === 0) return fallbackCategories;
      return data;
    } catch { return fallbackCategories; }
  }

  static async getHeroBanners() {
    try {
      const { data, error } = await db
        .from("hero_banners")
        .select("*")
        .eq("is_active", true)                  // ← correct column name from schema
        .order("position", { ascending: true });
      if (error || !data || data.length === 0) return fallbackHeroBanners;
      return data;
    } catch { return fallbackHeroBanners; }
  }

  /** Uses featured_slots JOIN products (not a direct products query) */
  static async getFeaturedProducts() {
    try {
      const { data, error } = await db
        .from("featured_slots")
        .select("sort_order, product:products(*, images:product_images(*))")
        .order("sort_order", { ascending: true })
        .limit(8);
      if (error || !data || data.length === 0) return fallbackProducts;
      // Unwrap the nested product object
      return data.map((row: Record<string, unknown>) => row.product);
    } catch { return fallbackProducts; }
  }

  static async getProductsBySub(categoryId: string, subCategoryId: string) {
    try {
      const { data, error } = await db
        .from("products")
        .select("*, images:product_images(*), variants:product_variants(*)")
        .eq("category_id", categoryId)
        .eq("sub_category_id", subCategoryId)
        .eq("is_active", true);                 // ← correct column name from schema
      if (error || !data || data.length === 0) {
        return fallbackProducts.filter(
          (p) => (!categoryId || p.category === categoryId) && (!subCategoryId || p.sub === subCategoryId)
        );
      }
      return data;
    } catch {
      return fallbackProducts.filter(
        (p) => (!categoryId || p.category === categoryId) && (!subCategoryId || p.sub === subCategoryId)
      );
    }
  }

  static async getProductById(id: string) {
    try {
      const { data, error } = await db
        .from("products")
        .select("*, images:product_images(*), variants:product_variants(*)")
        .eq("id", id)
        .single();
      if (error || !data) return fallbackProducts.find((p) => p.id === id) ?? fallbackProducts[0];
      return data;
    } catch { return fallbackProducts.find((p) => p.id === id) ?? fallbackProducts[0]; }
  }

  static async getRelatedProducts(categoryId: string, excludeId: string, limit = 4) {
    try {
      const { data, error } = await db
        .from("products")
        .select("*, images:product_images(*)")
        .eq("category_id", categoryId)
        .neq("id", excludeId)
        .eq("is_active", true)
        .limit(limit);
      if (error || !data) return [];
      return data;
    } catch { return []; }
  }

  /** Reels using correct reel_products join table */
  static async getReels() {
    try {
      const { data, error } = await db
        .from("reels")
        .select("*, reel_products(sort_order, products(*))")
        .eq("is_active", true)
        .order("position", { ascending: true });
      if (error || !data || data.length === 0) return fallbackReels;
      return data;
    } catch { return fallbackReels; }
  }

  /** Testimonials using correct is_active column */
  static async getTestimonials() {
    try {
      const { data, error } = await db
        .from("testimonials")
        .select("*")
        .eq("is_active", true)                  // ← correct column name from schema
        .order("position", { ascending: true });
      if (error || !data || data.length === 0) return fallbackTestimonials;
      return data;
    } catch { return fallbackTestimonials; }
  }

  // ──── Store Settings ─────────────────────────────────────────────────

  static async getStoreSettings() {
    try {
      const { data, error } = await db
        .from("store_settings")
        .select("*")
        .single();
      if (error || !data) return {
        store_name: "Butterflies Tailoring",
        area: "Coimbatore",
        tagline: "Coimbatore's Fastest Ladies Dress Designer",
        gst_percent: 5,
        default_delivery_fee: 49,
        free_above: 3999,
        whatsapp_no: "919876543210",
      };
      return data;
    } catch {
      return {
        store_name: "Butterflies Tailoring",
        area: "Coimbatore",
        tagline: "Coimbatore's Fastest Ladies Dress Designer",
        gst_percent: 5,
        default_delivery_fee: 49,
        free_above: 3999,
        whatsapp_no: "919876543210",
      };
    }
  }

  static async updateStoreSettings(payload: Record<string, unknown>) {
    try {
      const { data, error } = await db
        .from("store_settings")
        .update(payload)
        .select()
        .single();
      if (error || !data) return payload;
      return data;
    } catch { return payload; }
  }

  // ──── Admin Catalogue Queries ─────────────────────────────────────────

  /** Uses v_admin_products view for enriched product data */
  static async getAllProductsAdmin(filters?: { categorySlug?: string; subSlug?: string; search?: string; lowStockOnly?: boolean }) {
    try {
      let query = db.from("v_admin_products").select("*");
      if (filters?.categorySlug) query = query.eq("category_slug", filters.categorySlug);
      if (filters?.subSlug) query = query.eq("sub_slug", filters.subSlug);
      if (filters?.search) query = query.ilike("name", `%${filters.search}%`);
      if (filters?.lowStockOnly) query = query.eq("is_low_stock", true);
      const { data, error } = await query.order("created_at", { ascending: false });
      if (error || !data) return fallbackProducts;
      return data;
    } catch { return fallbackProducts; }
  }

  static async upsertProduct(productPayload: Record<string, unknown>) {
    try {
      const { data, error } = await db
        .from("products")
        .upsert(productPayload)
        .select()
        .single();
      if (error || !data) return { id: "p-new", ...productPayload };
      return data;
    } catch { return { id: "p-new", ...productPayload }; }
  }

  static async createDraftProduct(payload: Record<string, unknown>) {
    try {
      const { data: product, error } = await db
        .from("products")
        .insert({ ...payload, is_active: false })
        .select()
        .single();
      if (error || !product) return null;

      // Seed default size variants per spec
      const defaultSizes = ["XS", "S", "M", "L", "XL"];
      await db.from("product_variants").insert(
        defaultSizes.map((size) => ({
          product_id: product.id,
          size,
          available: true,
          stock_qty: 1,
        }))
      );
      return product;
    } catch { return null; }
  }

  static async deleteProduct(id: string) {
    try {
      await db.from("products").delete().eq("id", id);
    } catch { /* ignore */ }
    return true;
  }

  static async toggleVariantAvailability(variantId: string, available: boolean) {
    try {
      const { data, error } = await db
        .from("product_variants")
        .update({ available })
        .eq("id", variantId)
        .select()
        .single();
      if (error || !data) return null;
      return data;
    } catch { return null; }
  }

  static async insertProductImageRecord(productId: string, imageUrl: string, sortOrder: number) {
    try {
      const { data, error } = await db
        .from("product_images")
        .insert({ product_id: productId, url: imageUrl, sort_order: sortOrder })
        .select()
        .single();
      if (error || !data) return null;
      return data;
    } catch { return null; }
  }

  // ──── Reels Admin CRUD ───────────────────────────────────────────────

  static async getAllReelsAdmin() {
    try {
      const { data, error } = await db
        .from("reels")
        .select("*, reel_products(sort_order, products(*))")
        .order("position", { ascending: true });
      if (error || !data) return fallbackReels;
      return data;
    } catch { return fallbackReels; }
  }

  static async createReel(payload: Record<string, unknown>) {
    try {
      const { data, error } = await db
        .from("reels")
        .insert(payload)
        .select()
        .single();
      if (error || !data) return null;
      return data;
    } catch { return null; }
  }

  static async updateReel(id: string, payload: Record<string, unknown>) {
    try {
      const { data, error } = await db
        .from("reels")
        .update(payload)
        .eq("id", id)
        .select()
        .single();
      if (error || !data) return null;
      return data;
    } catch { return null; }
  }

  static async deleteReel(id: string) {
    try {
      await db.from("reels").delete().eq("id", id);
    } catch { /* ignore */ }
    return true;
  }

  static async tagProductsToReel(reelId: string, productIds: string[]) {
    try {
      // Clear existing tags first
      await db.from("reel_products").delete().eq("reel_id", reelId);
      if (productIds.length > 0) {
        await db.from("reel_products").insert(
          productIds.map((pid, idx) => ({ reel_id: reelId, product_id: pid, sort_order: idx }))
        );
      }
      return true;
    } catch { return false; }
  }

  // ──── Featured Slots ─────────────────────────────────────────────────

  static async getFeaturedSlots() {
    try {
      const { data, error } = await db
        .from("featured_slots")
        .select("sort_order, product:products(*, images:product_images(*))")
        .order("sort_order", { ascending: true });
      if (error || !data) return [];
      return data;
    } catch { return []; }
  }

  static async setFeaturedProducts(productIds: string[]) {
    try {
      // Delete all existing featured slots
      await db.from("featured_slots").delete().neq("id", "00000000-0000-0000-0000-000000000000");
      if (productIds.length > 0) {
        await db.from("featured_slots").insert(
          productIds.map((pid, idx) => ({ product_id: pid, sort_order: idx }))
        );
      }
      return true;
    } catch { return false; }
  }

  // ──── Admin Meta (sizes, colours, timelines) ─────────────────────────

  static async getAdminMeta() {
    try {
      const [sizes, colours, timelines, stages] = await Promise.all([
        db.from("sizes").select("*").order("position", { ascending: true }),
        db.from("colours").select("*").order("name", { ascending: true }),
        db.from("stitching_timelines").select("*").order("sort_order", { ascending: true }),
        db.from("order_stages").select("*").order("position", { ascending: true }),
      ]);
      return {
        sizes: sizes.data ?? [],
        colours: colours.data ?? [],
        timelines: timelines.data ?? [],
        order_stages: stages.data ?? [],
      };
    } catch {
      return {
        sizes: ["XS", "S", "M", "L", "XL", "XXL"].map((s) => ({ code: s, label: s, position: 0 })),
        colours: [],
        timelines: [
          { id: "1hr", label: "1-Hour Express", price_add: 500 },
          { id: "1day", label: "1-Day Delivery", price_add: 250 },
          { id: "3day", label: "3-Day Standard", price_add: 0 },
        ],
        order_stages: [],
      };
    }
  }
}
