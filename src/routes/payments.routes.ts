import { Router } from "express";
import crypto from "crypto";
import { requireAuth } from "../middlewares/auth.middleware.js";
import { env } from "../config/env.js";

export const paymentsRouter = Router();

// Create Razorpay Payment Intent
paymentsRouter.post("/payments/razorpay/intent", requireAuth, async (req, res, next) => {
  try {
    const { amount, receipt } = req.body as { amount: number; receipt: string };
    const amountInPaise = Math.round((amount || 0) * 100);

    const keyId = env.RAZORPAY_KEY_ID;
    const keySecret = env.RAZORPAY_KEY_SECRET;

    if (!keyId || !keySecret) {
      // Fallback simulated payment intent for dev testing
      res.json({
        success: true,
        data: {
          mode: "simulated",
          orderId: `sim_${receipt ?? "order"}_${Date.now()}`,
          amount: amountInPaise,
          currency: "INR",
        },
      });
      return;
    }

    // Call Razorpay API
    const response = await fetch("https://api.razorpay.com/v1/orders", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Basic ${Buffer.from(`${keyId}:${keySecret}`).toString("base64")}`,
      },
      body: JSON.stringify({
        amount: amountInPaise,
        currency: "INR",
        receipt: receipt || `rec_${Date.now()}`,
      }),
    });

    if (!response.ok) {
      res.status(502).json({ success: false, message: "Razorpay order creation failed" });
      return;
    }

    const orderData = (await response.json()) as { id: string };
    res.json({
      success: true,
      data: {
        mode: "razorpay",
        keyId,
        orderId: orderData.id,
        amount: amountInPaise,
        currency: "INR",
      },
    });
  } catch (err) { next(err); }
});

// Verify Razorpay Payment Signature
paymentsRouter.post("/payments/razorpay/verify", requireAuth, async (req, res, next) => {
  try {
    const { razorpayOrderId, razorpayPaymentId, signature } = req.body as {
      razorpayOrderId: string;
      razorpayPaymentId: string;
      signature: string;
    };

    const keySecret = env.RAZORPAY_KEY_SECRET;
    if (!keySecret) {
      res.json({ success: true, verified: true, mode: "simulated" });
      return;
    }

    const expectedSignature = crypto
      .createHmac("sha256", keySecret)
      .update(`${razorpayOrderId}|${razorpayPaymentId}`)
      .digest("hex");

    const verified = expectedSignature === signature;
    res.json({ success: true, verified });
  } catch (err) { next(err); }
});
