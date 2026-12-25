import { describe, expect, it } from "vitest";
import {
  SHIPPING_COST_ID_KEY,
  SHIPPING_COST_INTL_KEY,
  getShippingCostForCountry,
  getShippingZoneLabel,
  isIndonesiaCountry,
  parseShippingCost,
  shippingCostsFromRows,
} from "@/lib/shipping-cost";

describe("parseShippingCost", () => {
  it("parses blank as unconfigured", () => {
    expect(parseShippingCost(null)).toBeNull();
    expect(parseShippingCost(undefined)).toBeNull();
    expect(parseShippingCost("")).toBeNull();
    expect(parseShippingCost("   ")).toBeNull();
  });

  it("accepts zero and positive integer rupiah amounts", () => {
    expect(parseShippingCost("0")).toBe(0);
    expect(parseShippingCost("15000")).toBe(15000);
    expect(parseShippingCost(" 250000 ")).toBe(250000);
  });

  it("rejects negatives, decimals, and non-numeric values", () => {
    for (const value of ["-1", "1.5", "abc", "15.000", "99999999999"]) {
      expect(parseShippingCost(value)).toBeNull();
    }
  });
});

describe("shippingCostsFromRows", () => {
  it("reads domestic and international rates by key", () => {
    const costs = shippingCostsFromRows([
      { key: SHIPPING_COST_ID_KEY, value: "15000" },
      { key: SHIPPING_COST_INTL_KEY, value: "0" },
    ]);
    expect(costs).toEqual({ domestic: 15000, international: 0 });
  });

  it("leaves unset or invalid rates null", () => {
    const costs = shippingCostsFromRows([
      { key: SHIPPING_COST_ID_KEY, value: "not-a-number" },
    ]);
    expect(costs).toEqual({ domestic: null, international: null });
  });
});

describe("zone helpers", () => {
  it("treats ID as domestic and everything else as international", () => {
    expect(isIndonesiaCountry("ID")).toBe(true);
    expect(isIndonesiaCountry("id")).toBe(true);
    expect(isIndonesiaCountry("SG")).toBe(false);
    expect(isIndonesiaCountry(undefined)).toBe(true);
  });

  it("picks the rate for the destination country", () => {
    const costs = { domestic: 15000, international: 250000 };
    expect(getShippingCostForCountry(costs, "ID")).toBe(15000);
    expect(getShippingCostForCountry(costs, "US")).toBe(250000);
    expect(getShippingCostForCountry(costs, undefined)).toBe(15000);
  });

  it("returns a readable zone label", () => {
    expect(getShippingZoneLabel("ID")).toBe("Domestik (Indonesia)");
    expect(getShippingZoneLabel("JP")).toBe("Internasional");
  });
});
