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
