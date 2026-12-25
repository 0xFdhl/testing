import { describe, it, expect } from "vitest";
import {
  checkoutSchema,
  cartCheckoutSchema,
  toShippingAddress,
} from "@/schemas/checkout";

const shippingFields = {
  shippingCountry: "ID",
  shippingStreet: "Jl. Merdeka No. 12, Menteng",
  shippingCity: "Jakarta Pusat",
  shippingState: "DKI Jakarta",
  shippingPostalCode: "10110",
};

describe("checkoutSchema", () => {
  const validBase = {
    productSlug: "alpha-jacket",
    size: "M",
    quantity: 1,
    customerName: "Budi",
    customerEmail: "budi@example.com",
    customerPhone: "081234567890",
    ...shippingFields,
  };

  it("accepts a valid payload", () => {
    const res = checkoutSchema.safeParse(validBase);
    expect(res.success).toBe(true);
  });

  it("coerces string quantity to number", () => {
    const res = checkoutSchema.safeParse({ ...validBase, quantity: "3" });
    expect(res.success).toBe(true);
    if (res.success) expect(res.data.quantity).toBe(3);
  });

  it("rejects quantity below 1", () => {
    const res = checkoutSchema.safeParse({ ...validBase, quantity: 0 });
    expect(res.success).toBe(false);
  });

  it("rejects quantity above 10", () => {
    const res = checkoutSchema.safeParse({ ...validBase, quantity: 11 });
    expect(res.success).toBe(false);
  });

  it("accepts Indonesian phone formats and normalizes to E.164", () => {
    for (const phone of [
      "08123456789",
      "+628123456789",
      "628123456789",
      "0812-3456-789",
    ]) {
      const res = checkoutSchema.safeParse({ ...validBase, customerPhone: phone });
      expect(res.success).toBe(true);
      if (res.success) expect(res.data.customerPhone).toBe("+628123456789");
    }
  });

  it("accepts international phone for non-Indonesian addresses", () => {
    const res = checkoutSchema.safeParse({
      ...validBase,
      shippingCountry: "SG",
      customerPhone: "+65 9123 4567",
    });
    expect(res.success).toBe(true);
    if (res.success) {
      expect(res.data.customerPhone).toBe("+6591234567");
      expect(res.data.shippingCountry).toBe("SG");
    }
  });

  it("rejects Indonesian phone without country code for international address", () => {
    const res = checkoutSchema.safeParse({
      ...validBase,
      shippingCountry: "SG",
      customerPhone: "081234567890",
    });
    expect(res.success).toBe(false);
    if (!res.success) {
      expect(res.error.flatten().fieldErrors.customerPhone?.length).toBeGreaterThan(0);
    }
  });

  it("rejects international phone for an Indonesian address", () => {
    const res = checkoutSchema.safeParse({
      ...validBase,
      shippingCountry: "ID",
      customerPhone: "+6591234567",
    });
    expect(res.success).toBe(false);
  });

  it("rejects invalid phone formats", () => {
    expect(
      checkoutSchema.safeParse({ ...validBase, customerPhone: "123456789" })
        .success,
    ).toBe(false);
    expect(
      checkoutSchema.safeParse({ ...validBase, customerPhone: "08123" }).success,
    ).toBe(false);
  });

  it("rejects invalid email", () => {
    const res = checkoutSchema.safeParse({
      ...validBase,
      customerEmail: "not-an-email",
    });
    expect(res.success).toBe(false);
  });

  it("rejects name too short", () => {
    const res = checkoutSchema.safeParse({ ...validBase, customerName: "A" });
    expect(res.success).toBe(false);
  });

  it("requires a complete shipping address", () => {
    const withoutStreet: Record<string, unknown> = { ...validBase };
    delete withoutStreet.shippingStreet;
    expect(checkoutSchema.safeParse(withoutStreet).success).toBe(false);
    expect(
      checkoutSchema.safeParse({ ...validBase, shippingStreet: "abc" }).success,
    ).toBe(false);
    expect(
      checkoutSchema.safeParse({ ...validBase, shippingCity: "" }).success,
    ).toBe(false);
    expect(
      checkoutSchema.safeParse({ ...validBase, shippingState: "" }).success,
    ).toBe(false);
    expect(
      checkoutSchema.safeParse({ ...validBase, shippingCountry: "XX" }).success,
    ).toBe(false);
  });

  it("requires a 5 digit postal code for Indonesia", () => {
    expect(
      checkoutSchema.safeParse({ ...validBase, shippingPostalCode: "1011" })
        .success,
    ).toBe(false);
    expect(
      checkoutSchema.safeParse({ ...validBase, shippingPostalCode: "10110a" })
        .success,
    ).toBe(false);
    expect(
      checkoutSchema.safeParse({ ...validBase, shippingPostalCode: "10110" })
        .success,
    ).toBe(true);
    expect(
      checkoutSchema.safeParse({ ...validBase, shippingPostalCode: "" }).success,
    ).toBe(false);
  });

  it("allows optional or loose postal codes for international addresses", () => {
    expect(
      checkoutSchema.safeParse({
        ...validBase,
        shippingCountry: "SG",
        customerPhone: "+6591234567",
        shippingPostalCode: "",
      }).success,
    ).toBe(true);
    expect(
      checkoutSchema.safeParse({
        ...validBase,
        shippingCountry: "SG",
        customerPhone: "+6591234567",
        shippingPostalCode: "018956",
      }).success,
    ).toBe(true);
    expect(
      checkoutSchema.safeParse({
        ...validBase,
        shippingCountry: "GB",
        customerPhone: "+447700900123",
        shippingPostalCode: "SW1A 1AA",
      }).success,
    ).toBe(true);
  });

  it("builds a shipping address snapshot from checkout input", () => {
    const parsed = checkoutSchema.parse({
      ...validBase,
      shippingNotes: "  Pagar hitam  ",
    });
    expect(toShippingAddress(parsed)).toEqual({
      recipientName: "Budi",
      phone: "+6281234567890",
      street: "Jl. Merdeka No. 12, Menteng",
      city: "Jakarta Pusat",
      state: "DKI Jakarta",
      postalCode: "10110",
      country: "ID",
      notes: "Pagar hitam",
    });
  });

  it("builds an international shipping address snapshot", () => {
    const parsed = checkoutSchema.parse({
      ...validBase,
      shippingCountry: "SG",
      shippingRecipientName: "  Sari Tan  ",
      shippingStreet: "10 Marina Boulevard",
      shippingStreet2: "Level 20",
      shippingCity: "Singapore",
      shippingState: "Central Region",
      shippingPostalCode: "",
      customerPhone: "+65 9123 4567",
    });
    expect(toShippingAddress(parsed)).toEqual({
      recipientName: "Sari Tan",
      phone: "+6591234567",
      street: "10 Marina Boulevard",
      street2: "Level 20",
      city: "Singapore",
      state: "Central Region",
      country: "SG",
    });
  });
});

describe("cartCheckoutSchema", () => {
  const validBase = {
    items: [{ productSlug: "alpha-jacket", size: "M", quantity: 2 }],
    customerName: "Sari",
    customerEmail: "sari@example.com",
    customerPhone: "081234567890",
    ...shippingFields,
  };

  it("accepts a valid payload", () => {
    const res = cartCheckoutSchema.safeParse(validBase);
    expect(res.success).toBe(true);
  });

  it("rejects empty items array", () => {
    const res = cartCheckoutSchema.safeParse({ ...validBase, items: [] });
    expect(res.success).toBe(false);
  });

  it("rejects more than 20 items", () => {
    const items = Array.from({ length: 21 }, () => ({
      productSlug: "a",
      size: "M",
      quantity: 1,
    }));
    const res = cartCheckoutSchema.safeParse({ ...validBase, items });
    expect(res.success).toBe(false);
  });

  it("rejects quantity above 10 per item", () => {
    const res = cartCheckoutSchema.safeParse({
      ...validBase,
      items: [{ productSlug: "a", size: "M", quantity: 11 }],
    });
    expect(res.success).toBe(false);
  });

  it("validates international phone and postal code", () => {
    expect(
      cartCheckoutSchema.safeParse({
        ...validBase,
        shippingCountry: "US",
        shippingPostalCode: "94107",
        customerPhone: "+14155552671",
      }).success,
    ).toBe(true);
    expect(
      cartCheckoutSchema.safeParse({
        ...validBase,
        shippingCountry: "US",
        customerPhone: "4155552671",
      }).success,
    ).toBe(false);
  });
});
