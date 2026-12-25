import { formatIdr } from "@/lib/format-admin";
import { formatUsdFromCents } from "@/lib/format";

type MoneyOrder = {
  amount: number;
  currency: "IDR" | "USD";
  paymentAmount?: number | null;
};

type LineItemLike = {
  unitPrice: number;
  quantity: number;
  unitPriceMinor?: number;
};

export function formatOrderAmount(order: MoneyOrder): string {
  if (
    order.currency === "USD" &&
    typeof order.paymentAmount === "number" &&
    Number.isSafeInteger(order.paymentAmount)
  ) {
    return formatUsdFromCents(order.paymentAmount);
  }
  return formatIdr(order.amount);
}

export function formatOrderLineItemAmount(
  order: MoneyOrder,
  item: LineItemLike,
): string {
  if (order.currency === "USD" && typeof item.unitPriceMinor === "number") {
    return formatUsdFromCents(item.unitPriceMinor * item.quantity);
  }
  return formatIdr(item.unitPrice * item.quantity);
}

export function getOrderShippingDisplay(
  order: MoneyOrder & {
    lineItems?: LineItemLike[];
    shippingCost?: number;
  },
): { text: string; isFree: boolean } {
  if (
    order.currency === "USD" &&
    typeof order.paymentAmount === "number" &&
    order.lineItems &&
    order.lineItems.length > 0 &&
    order.lineItems.every((item) => typeof item.unitPriceMinor === "number")
  ) {
    const itemsMinor = order.lineItems.reduce(
      (sum, item) => sum + item.unitPriceMinor! * item.quantity,
      0,
    );
    const shippingMinor = order.paymentAmount - itemsMinor;
    if (Number.isSafeInteger(shippingMinor) && shippingMinor >= 0) {
      return shippingMinor === 0
        ? { text: "Gratis", isFree: true }
        : { text: formatUsdFromCents(shippingMinor), isFree: false };
    }
  }

  const shippingCost = order.shippingCost ?? 0;
  return shippingCost === 0
    ? { text: "Gratis", isFree: true }
    : { text: formatIdr(shippingCost), isFree: false };
}
