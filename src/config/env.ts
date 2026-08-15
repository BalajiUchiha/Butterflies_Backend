import dotenv from "dotenv";
import { z } from "zod";

dotenv.config();

const envSchema = z.object({
  PORT: z.string().default("3001"),
  NODE_ENV: z.enum(["development", "production", "test"]).default("development"),
  SUPABASE_URL: z.string().url().default("https://stxpfjevdmwwonczkccb.supabase.co"),
  SUPABASE_SERVICE_ROLE_KEY: z.string().default("eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.dummy"),
  // Cloudflare R2 storage
  CLOUDFLARE_R2_ACCOUNT_ID: z.string().optional(),
  CLOUDFLARE_R2_ACCESS_KEY_ID: z.string().optional(),
  CLOUDFLARE_R2_SECRET_ACCESS_KEY: z.string().optional(),
  R2_BUCKET: z.string().default("butterflies-media"),
  R2_CDN_URL: z.string().default("https://media.butterfliestailoring.com"),
  // Razorpay Gateway Keys
  RAZORPAY_KEY_ID: z.string().optional(),
  RAZORPAY_KEY_SECRET: z.string().optional(),
  // n8n webhook engine for WhatsApp broadcast dispatch
  N8N_WEBHOOK_URL: z.string().default("https://n8n.butterfliestailoring.com/webhook"),
  N8N_WEBHOOK_SECRET: z.string().default("dev-secret"),
});

export const env = envSchema.parse(process.env);
