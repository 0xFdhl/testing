import { describe, expect, it } from "vitest";
import {
  calculateOrderTotals,
  formatPricingItemAmount,
  formatPricingMinor,
  formatPricingShipping,
  roundIdrToUsdCents,
} from "@/lib/pricing";

const USD_RATE = 0.000064;

describe("calculateOrderTotals", () => {
  it("adds domestic shipping to the IDR total", () => {
    const totals = calculateOrderTotals(
      [{ unitPrice: 100_000, quantity: 2 }],
      15_000,
      "ID",
      USD_RATE,
    );
    expect(totals.isInternational).toBe(false);
    expect(totals.currency).toBe("IDR");
    expect(totals.subtotalIdr).toBe(200_000);
    expect(totals.subtotalPaymentMinor).toBe(200_000);
    expect(totals.totalIdr).toBe(215_000);
    expect(totals.totalPaymentMinor).toBe(215_000);
  });

  it("converts items and shipping to USD cents for international destinations", () => {
    const totals = calculateOrderTotals(
      [{ unitPrice: 100_000, quantity: 2 }],
      250_000,
      "SG",
      USD_RATE,
    );
    const itemMinor = roundIdrToUsdCents(100_000, USD_RATE) * 2;
    const shippingMinor = roundIdrToUsdCents(250_000, USD_RATE);
    expect(totals.isInternational).toBe(true);
    expect(totals.currency).toBe("USD");
    expect(totals.totalIdr).toBe(450_000);
    expect(totals.subtotalPaymentMinor).toBe(itemMinor);
    expect(totals.totalPaymentMinor).toBe(itemMinor + shippingMinor);
  });

  it("treats zero shipping as free shipping", () => {
    const totals = calculateOrderTotals(
      [{ unitPrice: 100_000, quantity: 1 }],
      0,
      "ID",
      USD_RATE,
    );
    expect(totals.totalPaymentMinor).toBe(100_000);
  });

  it("returns no total when shipping is not configured", () => {
    const totals = calculateOrderTotals(
      [{ unitPrice: 100_000, quantity: 1 }],
      null,
      "ID",
      USD_RATE,
    );
    expect(totals.shippingCostIdr).toBeNull();
    expect(totals.totalIdr).toBeNull();
    expect(totals.totalPaymentMinor).toBeNull();
  });
});

describe("pricing formatters", () => {
  it("formats IDR and USD values", () => {
    expect(formatPricingMinor("IDR", 150_000)).toBe("Rp.150.000");
    expect(formatPricingMinor("USD", 1_280)).toBe("$12.80");
  });

  it("formats item amounts per currency", () => {
    expect(formatPricingItemAmount("IDR", 100_000, 2, USD_RATE)).toBe(
      "Rp.200.000",
    );
    expect(formatPricingItemAmount("USD", 100_000, 2, USD_RATE)).toBe("$12.80");
  });

  it("formats shipping states", () => {
    expect(formatPricingShipping("IDR", null, USD_RATE)).toBe("Belum diatur");
    expect(formatPricingShipping("IDR", 0, USD_RATE)).toBe("Gratis");
    expect(formatPricingShipping("IDR", 15_000, USD_RATE)).toBe("Rp.15.000");
    expect(formatPricingShipping("USD", 250_000, USD_RATE)).toBe("$16.00");
  });
});
