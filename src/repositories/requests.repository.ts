import { db } from "../config/db.js";

export class RequestsRepository {
  static async createCustomRequest(requestPayload: Record<string, unknown>) {
    const { data, error } = await db
      .from("custom_requests")
      .insert([requestPayload])
      .select()
      .single();
    if (error) throw error;
    return data;
  }

  static async getRequestsByCustomer(customerId: string) {
    const { data, error } = await db
      .from("custom_requests")
      .select("*")
      .eq("customer_id", customerId)
      .order("created_at", { ascending: false });
    if (error) throw error;
    return data;
  }

  static async getAllRequests() {
    const { data, error } = await db
      .from("custom_requests")
      .select("*, customers(*)")
      .order("created_at", { ascending: false });
    if (error) throw error;
    return data;
  }

  static async getRequestById(id: string) {
    const { data, error } = await db
      .from("custom_requests")
      .select("*, customers(*)")
      .eq("id", id)
      .single();
    if (error && error.code !== "PGRST116") throw error;
    return data;
  }

  static async updateRequestStatus(id: string, status: string, updates?: Record<string, unknown>) {
    const payload = { status, updated_at: new Date().toISOString(), ...updates };
    const { data, error } = await db
      .from("custom_requests")
      .update(payload)
      .eq("id", id)
      .select()
      .single();
    if (error) throw error;
    return data;
  }

  static async convertRequestToOrderRpc(requestId: string, adminUserId: string) {
    const { data, error } = await db.rpc("convert_request_to_order", {
      p_request_id: requestId,
      p_admin_id: adminUserId,
    });
    if (error) throw error;
    return data;
  }
}
