import { OrdersRepository } from "../repositories/orders.repository.js";

export class OrdersService {
  static async placeOrder(customerId: string, payload: {
    items: Record<string, unknown>[];
    shipping_address?: Record<string, unknown>;
    address_id?: string;
    delivery_type?: string;
    payment_method: string;
    payment_status?: string;
    razorpay_order_id?: string;
    razorpay_payment_id?: string;
    customer_notes?: string;
    express_timeline?: string;
  }) {
    const subtotal = payload.items.reduce(
      (acc, item) => acc + (Number(item.price) || 0) * (Number(item.qty) || 1), 0
    );
    const taxableValue = Math.round(subtotal / 1.05); // Back-calculate pre-GST (5% inclusive)
    const gstAmount = subtotal - taxableValue;
    const deliveryFee = subtotal > 3999 ? 0 : 49;

    const orderPayload: Record<string, unknown> = {
      customer_id: customerId,
      address_id: payload.address_id,
      delivery_type: payload.delivery_type ?? "doorstep",
      payment_method: payload.payment_method,
      payment_status: payload.payment_method === "cod" ? "pending" : (payload.payment_status ?? "paid"),
      razorpay_order_id: payload.razorpay_order_id,
      razorpay_payment_id: payload.razorpay_payment_id,
      subtotal,
      taxable_value: taxableValue,
      gst_amount: gstAmount,
      delivery_fee: deliveryFee,
      customer_notes: payload.customer_notes,
      stage: "placed",
      created_at: new Date().toISOString(),
    };

    return await OrdersRepository.createOrder(orderPayload, payload.items);
  }

  static async getCustomerOrders(customerId: string) {
    return await OrdersRepository.getOrdersByCustomer(customerId);
  }

  static async getCustomerOrderById(id: string, customerId: string) {
    const order = await OrdersRepository.getOrderByIdCustomer(id, customerId);
    if (!order) {
      const err = new Error("Order not found");
      (err as unknown as { statusCode: number }).statusCode = 404;
      throw err;
    }
    return order;
  }

  static async getAllOrdersAdmin(filters?: { stage?: string; delivery_type?: string }) {
    if (filters && (filters.stage || filters.delivery_type)) {
      return await OrdersRepository.getFilteredOrdersAdmin(filters);
    }
    return await OrdersRepository.getAllOrdersAdmin();
  }

  static async getOrderByIdAdmin(id: string) {
    const order = await OrdersRepository.getOrderByIdAdmin(id);
    if (!order) {
      const err = new Error("Order not found");
      (err as unknown as { statusCode: number }).statusCode = 404;
      throw err;
    }
    return order;
  }

  static async setOrderStageAdmin(id: string, stage: string, changedBy: string, notes?: string) {
    return await OrdersRepository.updateOrderStatus(id, stage, changedBy, notes);
  }

  static async createShipmentAdmin(orderId: string, payload: {
    courier: string;
    awb: string;
    service?: string;
    expected_date?: string;
  }) {
    return await OrdersRepository.createShipment(orderId, payload);
  }
}
