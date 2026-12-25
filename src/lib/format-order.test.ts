import { describe, expect, it } from "vitest";
import {
  formatOrderAmount,
  formatOrderLineItemAmount,
  getOrderShippingDisplay,
} from "@/lib/format-order";

describe("formatOrderAmount", () => {
  it("uses IDR amount for Indonesian orders", () => {
    expect(
      formatOrderAmount({ amount: 215_000, currency: "IDR", paymentAmount: 215_000 }),
    ).toBe("Rp\u00a0215.000");
  });

  it("uses actual USD payment amount for international orders", () => {
    expect(
      formatOrderAmount({ amount: 450_000, currency: "USD", paymentAmount: 2_880 }),
    ).toBe("$28.80");
  });

  it("falls back to IDR when USD payment amount is missing", () => {
    expect(formatOrderAmount({ amount: 100_000, currency: "USD" })).toContain(
      "100.000",
    );
  });
});

describe("formatOrderLineItemAmount", () => {
  it("prefers stored per-unit payment minor for USD orders", () => {
    expect(
      formatOrderLineItemAmount(
        { amount: 200_000, currency: "USD", paymentAmount: 1_280 },
        { unitPrice: 100_000, quantity: 2, unitPriceMinor: 640 },
      ),
    ).toBe("$12.80");
  });

  it("uses IDR catalog price for domestic orders", () => {
    expect(
      formatOrderLineItemAmount(
        { amount: 200_000, currency: "IDR", paymentAmount: 200_000 },
        { unitPrice: 100_000, quantity: 2 },
      ),
    ).toBe("Rp\u00a0200.000");
  });
});

describe("getOrderShippingDisplay", () => {
  it("derives USD shipping from payment minus items", () => {
    expect(
      getOrderShippingDisplay({
        amount: 450_000,
        currency: "USD",
        paymentAmount: 2_880,
        lineItems: [{ unitPrice: 100_000, quantity: 2, unitPriceMinor: 640 }],
      }),
    ).toEqual({ text: "$16.00", isFree: false });
  });

  it("shows free shipping when shipping cost is zero", () => {
    expect(
      getOrderShippingDisplay({
        amount: 200_000,
        currency: "IDR",
        paymentAmount: 200_000,
        shippingCost: 0,
      }),
    ).toEqual({ text: "Gratis", isFree: true });
  });

  it("shows IDR shipping for domestic orders", () => {
    expect(
      getOrderShippingDisplay({
        amount: 215_000,
        currency: "IDR",
        paymentAmount: 215_000,
        shippingCost: 15_000,
      }),
    ).toEqual({ text: "Rp\u00a015.000", isFree: false });
  });
});
