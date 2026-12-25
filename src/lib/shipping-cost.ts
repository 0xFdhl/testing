export const SHIPPING_COST_ID_KEY = "shipping_cost_id";
export const SHIPPING_COST_INTL_KEY = "shipping_cost_intl";
export const MAX_SHIPPING_COST_IDR = 2_147_483_647;

export type ShippingCosts = {
  domestic: number | null;
  international: number | null;
};

export function parseShippingCost(
  value: string | null | undefined,
): number | null {
  if (value == null) return null;
  const trimmed = value.trim();
  if (!/^\d{1,10}$/.test(trimmed)) return null;
  const amount = Number(trimmed);
  if (
    !Number.isSafeInteger(amount) ||
    amount < 0 ||
    amount > MAX_SHIPPING_COST_IDR
  ) {
    return null;
  }
  return amount;
}

export function isIndonesiaCountry(country: string | undefined): boolean {
  return (country ?? "ID").trim().toUpperCase() === "ID";
}

export function getShippingCostForCountry(
  costs: ShippingCosts,
  country: string | undefined,
): number | null {
  return isIndonesiaCountry(country) ? costs.domestic : costs.international;
}

export function getShippingZoneLabel(country: string | undefined): string {
  return isIndonesiaCountry(country) ? "Domestik (Indonesia)" : "Internasional";
}

export function shippingCostsFromRows(
  rows: Array<{ key: string; value: string }>,
): ShippingCosts {
  const byKey = new Map(rows.map((row) => [row.key, row.value]));
  return {
    domestic: parseShippingCost(byKey.get(SHIPPING_COST_ID_KEY)),
    international: parseShippingCost(byKey.get(SHIPPING_COST_INTL_KEY)),
  };
}
