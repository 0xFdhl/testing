import { formatIdr, formatUsdFromCents } from "@/lib/format";
import { isIndonesiaCountry } from "@/lib/shipping-cost";

export type PricingItem = { unitPrice: number; quantity: number };

export type OrderTotals = {
  isInternational: boolean;
  currency: "IDR" | "USD";
  subtotalIdr: number;
  shippingCostIdr: number | null;
  totalIdr: number | null;
  subtotalPaymentMinor: number;
  totalPaymentMinor: number | null;
};

export function roundIdrToUsdCents(idr: number, usdRate: number): number {
  return Math.round(idr * usdRate * 100);
}

export function calculateOrderTotals(
  items: PricingItem[],
  shippingCostIdr: number | null,
  country: string,
  usdRate: number,
): OrderTotals {
  const isInternational = !isIndonesiaCountry(country);
  const currency: "IDR" | "USD" = isInternational ? "USD" : "IDR";
  const subtotalIdr = items.reduce(
    (sum, item) => sum + item.unitPrice * item.quantity,
    0,
  );
  const subtotalPaymentMinor = items.reduce(
    (sum, item) =>
      sum +
      (isInternational
        ? roundIdrToUsdCents(item.unitPrice, usdRate)
        : item.unitPrice) *
        item.quantity,
    0,
  );

  if (shippingCostIdr === null) {
    return {
      isInternational,
      currency,
      subtotalIdr,
      shippingCostIdr: null,
      totalIdr: null,
      subtotalPaymentMinor,
      totalPaymentMinor: null,
    };
  }

  const totalIdr = subtotalIdr + shippingCostIdr;
  const shippingPaymentMinor = isInternational
    ? roundIdrToUsdCents(shippingCostIdr, usdRate)
    : shippingCostIdr;

  return {
    isInternational,
    currency,
    subtotalIdr,
    shippingCostIdr,
    totalIdr,
    subtotalPaymentMinor,
    totalPaymentMinor: subtotalPaymentMinor + shippingPaymentMinor,
  };
}

export function formatPricingMinor(
  currency: "IDR" | "USD",
  minor: number,
): string {
  return currency === "USD" ? formatUsdFromCents(minor) : formatIdr(minor);
}

export function formatPricingItemAmount(
  currency: "IDR" | "USD",
  unitPriceIdr: number,
  quantity: number,
  usdRate: number,
): string {
  if (currency === "USD") {
    return formatUsdFromCents(
      roundIdrToUsdCents(unitPriceIdr, usdRate) * quantity,
    );
  }
  return formatIdr(unitPriceIdr * quantity);
}

export function formatPricingShipping(
  currency: "IDR" | "USD",
  shippingCostIdr: number | null,
  usdRate: number,
): string {
  if (shippingCostIdr === null) return "Belum diatur";
  if (shippingCostIdr === 0) return "Gratis";
  return formatPricingMinor(
    currency,
    currency === "USD"
      ? roundIdrToUsdCents(shippingCostIdr, usdRate)
      : shippingCostIdr,
  );
}
