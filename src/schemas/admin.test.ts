import { describe, it, expect } from "vitest";
import {
  loginSchema,
  productFormSchema,
  orderStatusSchema,
  updateOrderStatusSchema,
  updateShipmentSchema,
  settingsSchema,
} from "@/schemas/admin";

describe("loginSchema", () => {
  it("accepts valid email + password", () => {
    expect(
      loginSchema.safeParse({
        email: "admin@yourbrand.com",
        password: "secret",
      }).success,
    ).toBe(true);
  });

  it("rejects invalid email", () => {
    expect(
      loginSchema.safeParse({ email: "nope", password: "secret" }).success,
    ).toBe(false);
  });

  it("rejects empty password", () => {
    expect(
      loginSchema.safeParse({ email: "admin@yourbrand.com", password: "" })
        .success,
    ).toBe(false);
  });
});

describe("productFormSchema", () => {
  const validBase = {
    name: "Alpha Jacket",
    slug: "alpha-jacket",
    description: "Warm jacket",
    category: "jacket",
    price: 1200000,
    images: ["https://example.com/img.jpg"],
    stock: { M: 10, L: 5, XL: 0 },
    sizingInfo: [],
    shippingInfo: [],
    returnsInfo: [],
  };

  it("accepts a valid product", () => {
    expect(productFormSchema.safeParse(validBase).success).toBe(true);
  });

  it("coerces string price to number", () => {
    expect(
      productFormSchema.safeParse({ ...validBase, price: "150000" }).success,
    ).toBe(true);
  });

  it("rejects negative price", () => {
    expect(
      productFormSchema.safeParse({ ...validBase, price: -1 }).success,
    ).toBe(false);
  });

  it("rejects slug with uppercase or spaces", () => {
    expect(
      productFormSchema.safeParse({ ...validBase, slug: "Alpha Jacket" })
        .success,
    ).toBe(false);
  });

  it("rejects unknown category", () => {
    expect(
      productFormSchema.safeParse({ ...validBase, category: "boots" }).success,
    ).toBe(false);
  });

  it("requires at least one image", () => {
    expect(
      productFormSchema.safeParse({ ...validBase, images: [] }).success,
    ).toBe(false);
  });

  it("accepts a site-relative image path", () => {
    expect(
      productFormSchema.safeParse({
        ...validBase,
        images: ["https://example.test/products/x.webp"],
      }).success,
    ).toBe(true);
  });

  it("rejects non-http url scheme", () => {
    expect(
      productFormSchema.safeParse({
        ...validBase,
        images: ["ftp://example.com/x.webp"],
      }).success,
    ).toBe(false);
  });

  it("rejects negative stock", () => {
    expect(
      productFormSchema.safeParse({ ...validBase, stock: { M: -1 } }).success,
    ).toBe(false);
  });
});

describe("orderStatusSchema", () => {
  it("accepts valid statuses", () => {
    for (const s of ["PENDING", "PAID", "EXPIRED", "CANCELLED"]) {
      expect(orderStatusSchema.safeParse(s).success).toBe(true);
    }
  });

  it("rejects unknown status", () => {
    expect(orderStatusSchema.safeParse("REFUNDED").success).toBe(false);
  });
});

describe("updateOrderStatusSchema", () => {
  it("accepts externalId + valid status", () => {
    expect(
      updateOrderStatusSchema.safeParse({
        externalId: "ORD-abc",
        status: "PAID",
      }).success,
    ).toBe(true);
  });

  it("rejects empty externalId", () => {
    expect(
      updateOrderStatusSchema.safeParse({
        externalId: "",
        status: "PAID",
      }).success,
    ).toBe(false);
  });
});

describe("settingsSchema", () => {
  const base = {
    xenditMode: "test",
    appUrl: "https://example.com",
    adminsCanEditPhotos: "on",
    shippingCostId: "15000",
    shippingCostIntl: "250000",
  };

  it("accepts valid settings", () => {
    const parsed = settingsSchema.safeParse(base);
    expect(parsed.success).toBe(true);
    if (parsed.success) {
      expect(parsed.data.shippingCostId).toBe(15000);
      expect(parsed.data.shippingCostIntl).toBe(250000);
    }
  });

  it("treats blank shipping cost as unconfigured", () => {
    const parsed = settingsSchema.safeParse({
      ...base,
      shippingCostId: "",
      shippingCostIntl: "  ",
    });
    expect(parsed.success).toBe(true);
    if (parsed.success) {
      expect(parsed.data.shippingCostId).toBeNull();
      expect(parsed.data.shippingCostIntl).toBeNull();
    }
  });

  it("accepts zero shipping cost as free shipping", () => {
    const parsed = settingsSchema.safeParse({
      ...base,
      shippingCostId: "0",
      shippingCostIntl: "0",
    });
    expect(parsed.success).toBe(true);
    if (parsed.success) {
      expect(parsed.data.shippingCostId).toBe(0);
      expect(parsed.data.shippingCostIntl).toBe(0);
    }
  });

  it("rejects invalid shipping costs", () => {
    for (const value of ["-1", "abc", "1.5", "9999999999"]) {
      expect(
        settingsSchema.safeParse({ ...base, shippingCostId: value }).success,
      ).toBe(false);
    }
  });

  it("rejects unknown xendit mode", () => {
    expect(
      settingsSchema.safeParse({ ...base, xenditMode: "sandbox" }).success,
    ).toBe(false);
  });

  it("rejects invalid url", () => {
    expect(
      settingsSchema.safeParse({ ...base, appUrl: "not-a-url" }).success,
    ).toBe(false);
  });

  it("rejects invalid photo toggle value", () => {
    expect(
      settingsSchema.safeParse({ ...base, adminsCanEditPhotos: "maybe" })
        .success,
    ).toBe(false);
  });
});

describe("updateShipmentSchema", () => {
  it("accepts processing without courier or tracking", () => {
    expect(
      updateShipmentSchema.safeParse({
        externalId: "ORD-1",
        fulfillmentStatus: "PROCESSING",
        shippingCourier: "",
        trackingNumber: "",
      }).success,
    ).toBe(true);
  });

  it("requires courier and tracking number when shipped", () => {
    expect(
      updateShipmentSchema.safeParse({
        externalId: "ORD-1",
        fulfillmentStatus: "SHIPPED",
        shippingCourier: "JNE",
        trackingNumber: "",
      }).success,
    ).toBe(false);
    expect(
      updateShipmentSchema.safeParse({
        externalId: "ORD-1",
        fulfillmentStatus: "SHIPPED",
        shippingCourier: "",
        trackingNumber: "JNE123",
      }).success,
    ).toBe(false);
    expect(
      updateShipmentSchema.safeParse({
        externalId: "ORD-1",
        fulfillmentStatus: "SHIPPED",
        shippingCourier: "JNE",
        trackingNumber: "JNE1234567890",
      }).success,
    ).toBe(true);
  });

  it("rejects invalid tracking number characters", () => {
    expect(
      updateShipmentSchema.safeParse({
        externalId: "ORD-1",
        fulfillmentStatus: "DELIVERED",
        shippingCourier: "J&T",
        trackingNumber: "<script>",
      }).success,
    ).toBe(false);
  });

  it("rejects unknown fulfillment status", () => {
    expect(
      updateShipmentSchema.safeParse({
        externalId: "ORD-1",
        fulfillmentStatus: "ON_THE_WAY",
      }).success,
    ).toBe(false);
  });
});
