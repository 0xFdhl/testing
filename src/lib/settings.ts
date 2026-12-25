import "server-only";
import { prisma } from "@/lib/prisma";
import {
  SHIPPING_COST_ID_KEY,
  SHIPPING_COST_INTL_KEY,
  shippingCostsFromRows,
  type ShippingCosts,
} from "@/lib/shipping-cost";

export async function getShippingCosts(): Promise<ShippingCosts> {
  const rows = await prisma.appSetting.findMany({
    where: { key: { in: [SHIPPING_COST_ID_KEY, SHIPPING_COST_INTL_KEY] } },
    select: { key: true, value: true },
  });
  return shippingCostsFromRows(rows);
}

/**
 * Resolve the public base URL for redirects/webhooks.
 * Admin-saved `app_url` takes precedence over the deployment env fallback.
 */
export async function getEffectiveAppUrl(): Promise<string> {
  const setting = await prisma.appSetting.findUnique({
    where: { key: "app_url" },
    select: { value: true },
  });
  const raw =
    setting?.value?.trim() || process.env.NEXT_PUBLIC_APP_URL?.trim() || "";
  if (!raw) {
    if (process.env.NODE_ENV === "production") {
      throw new Error("APP_URL is not configured");
    }
    return "http://localhost:3000";
  }
  let parsed: URL;
  try {
    parsed = new URL(raw);
  } catch {
    throw new Error("APP_URL is invalid");
  }
  if (parsed.protocol !== "https:" && parsed.protocol !== "http:") {
    throw new Error("APP_URL must use http or https");
  }
  return raw.replace(/\/+$/, "");
}
