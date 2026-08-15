import { RequestsRepository } from "../repositories/requests.repository.js";

export class RequestsService {
  static async submitCustomRequest(customerId: string, payload: Record<string, unknown>) {
    const formatted = {
      ...payload,
      customer_id: customerId,
      status: "pending_review",
      created_at: new Date().toISOString(),
    };
    return await RequestsRepository.createCustomRequest(formatted);
  }

  static async getCustomerRequests(customerId: string) {
    return await RequestsRepository.getRequestsByCustomer(customerId);
  }

  static async getAllRequestsAdmin() {
    return await RequestsRepository.getAllRequests();
  }

  static async getRequestById(id: string) {
    const req = await RequestsRepository.getRequestById(id);
    if (!req) {
      const err = new Error("Custom stitching request not found");
      (err as unknown as { statusCode: number }).statusCode = 404;
      throw err;
    }
    return req;
  }

  static async submitQuoteAdmin(id: string, quoteAmount: number, estimatedDays: number) {
    return await RequestsRepository.updateRequestStatus(id, "quoted", {
      quoted_amount: quoteAmount,
      estimated_days: estimatedDays,
    });
  }

  static async updateStatus(id: string, status: string, notes?: string) {
    return await RequestsRepository.updateRequestStatus(id, status, { notes });
  }

  static async convertToOrder(requestId: string, adminUserId: string) {
    return await RequestsRepository.convertRequestToOrderRpc(requestId, adminUserId);
  }
}
