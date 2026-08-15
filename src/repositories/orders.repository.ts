import { db } from "../config/db.js";

export class OrdersRepository {
  static async createOrder(orderPayload: Record<string, unknown>, items: Record<string, unknown>[]) {
    const { data: order, error: orderErr } = await db
      .from("orders")
      .insert([orderPayload])
      .select()
      .single();
    if (orderErr) throw orderErr;

    // Insert line items (triggers atomic stock check via enforce_stock_on_order_item)
    const formattedItems = items.map((item) => ({
      order_id: order.id,
      variant_id: item.variant_id,
      product_name_snapshot: item.name,
      size_snapshot: item.size,
      colour_snapshot: item.colour || "Design Colour",
      unit_price: item.price,
      qty: item.qty,
      image_url_snapshot: item.image ?? null,
    }));
    const { error: itemsErr } = await db.from("order_items").insert(formattedItems);
    if (itemsErr) throw itemsErr;
    return order;
  }

  static async getOrdersByCustomer(customerId: string) {
    const { data, error } = await db
      .from("orders")
      .select("*, items:order_items(*)")
      .eq("customer_id", customerId)
      .order("created_at", { ascending: false });
    if (error) throw error;
    return data;
  }

  static async getOrderByIdCustomer(id: string, customerId: string) {
    const { data, error } = await db
      .from("orders")
      .select("*, items:order_items(*), shipment:shipments(*, scans:shipment_scans(*)), address:addresses(*)")
      .eq("id", id)
      .eq("customer_id", customerId)  // RLS enforced: customer can only read own order
      .single();
    if (error && error.code !== "PGRST116") throw error;
    return data;
  }

  static async getAllOrdersAdmin() {
    const { data, error } = await db
      .from("v_admin_orders")            // ← uses the enriched admin view
      .select("*, items:order_items(*)")
      .order("created_at", { ascending: false });
    if (error) throw error;
    return data ?? [];
  }

  static async getOrderByIdAdmin(id: string) {
    const { data, error } = await db
      .from("v_admin_orders")
      .select("*, items:order_items(*), shipment:shipments(*, scans:shipment_scans(*))")
      .eq("id", id)
      .single();
    if (error && error.code !== "PGRST116") throw error;
    return data;
  }

  static async getFilteredOrdersAdmin(filters: { stage?: string; delivery_type?: string }) {
    let query = db.from("v_admin_orders").select("*, items:order_items(*)");
    if (filters.stage) query = query.eq("stage", filters.stage);
    if (filters.delivery_type) query = query.eq("delivery_type", filters.delivery_type);
    const { data, error } = await query.order("created_at", { ascending: false });
    if (error) throw error;
    return data ?? [];
  }

  /** Updates order stage AND inserts audit event row per spec */
  static async updateOrderStatus(id: string, stage: string, changedBy: string, notes?: string) {
    const payload: Record<string, unknown> = { stage, updated_at: new Date().toISOString() };
    if (notes) payload.stage_notes = notes;

    const { data, error } = await db
      .from("orders")
      .update(payload)
      .eq("id", id)
      .select()
      .single();
    if (error) throw error;

    // Insert audit event row per spec (admin_api_contract §7)
    await db.from("order_stage_events").insert({
      order_id: id,
      stage,
      changed_by: changedBy,
      created_at: new Date().toISOString(),
    });

    return data;
  }

  /** Creates a proper shipments record (not just a column update) */
  static async createShipment(orderId: string, payload: {
    courier: string;
    awb: string;
    service?: string;
    expected_date?: string;
  }) {
    const trackingUrl = payload.courier.toLowerCase().includes("blue dart")
      ? `https://www.bluedart.com/tracking?handler=tnt&action=awbquery&awb=${encodeURIComponent(payload.awb)}`
      : undefined;

    const { data: shipment, error: shipErr } = await db
      .from("shipments")
      .insert({
        order_id: orderId,
        courier: payload.courier,
        awb: payload.awb,
        service: payload.service ?? "Domestic Priority",
        tracking_url: trackingUrl,
        handed_over_at: new Date().toISOString(),
        expected_date: payload.expected_date,
      })
      .select()
      .single();
    if (shipErr) throw shipErr;

    // Also advance order stage to 'shipped'
    await db.from("orders").update({ stage: "shipped", updated_at: new Date().toISOString() }).eq("id", orderId);

    return shipment;
  }
}
