import { beforeEach, describe, expect, it, vi } from "vitest";

const orderMock = vi.hoisted(() => ({
  findUnique: vi.fn(),
  findFirst: vi.fn(),
  updateMany: vi.fn(),
  groupBy: vi.fn(),
}));

vi.mock("@/lib/prisma", () => ({
  prisma: { order: orderMock },
}));

import {
  getLatestOrderByUserId,
  getPaidOrderTotalsByUserId,
  updateOrderShipment,
} from "./store";

const createdAt = new Date("2026-12-01T00:00:00Z");

function orderRow(patch: Record<string, unknown> = {}) {
  return {
    id: "order-1",
    externalId: "ORD-1",
    userId: "user-1",
    xenditInvoiceId: null,
    gatewayInvoiceId: null,
    invoiceUrl: null,
    provider: "xendit",
    currency: "IDR",
    status: "PAID",
    lineItems: [],
    amount: 100000,
    paymentAmount: 100000,
    shippingCost: 0,
    customerName: "Budi",
    customerEmail: "budi@example.com",
    customerPhone: "+6281234567890",
    fulfillmentStatus: "UNFULFILLED",
    shippingAddress: {
      recipientName: "Budi",
      phone: "+6281234567890",
      street: "Jl. Mawar 1",
      city: "Jakarta",
      state: "DKI Jakarta",
      postalCode: "12345",
      country: "ID",
    },
    shippingCourier: null,
    trackingNumber: null,
    shippedAt: null,
    deliveredAt: null,
    createdAt,
    paidAt: createdAt,
    expiredAt: null,
    cancelledAt: null,
    ...patch,
  };
}

function mockExisting(
  existingPatch: Record<string, unknown> = {},
  updatedPatch: Record<string, unknown> = {},
) {
  const existing = orderRow(existingPatch);
  orderMock.findUnique
    .mockResolvedValueOnce(existing)
    .mockResolvedValueOnce(orderRow({ ...existingPatch, ...updatedPatch }));
  return existing;
}

beforeEach(() => {
  orderMock.findUnique.mockReset();
  orderMock.findFirst.mockReset();
  orderMock.updateMany.mockReset();
  orderMock.groupBy.mockReset();
  orderMock.updateMany.mockResolvedValue({ count: 1 });
});

describe("updateOrderShipment", () => {
  it("returns an error when the order does not exist", async () => {
    orderMock.findUnique.mockResolvedValue(null);
    const result = await updateOrderShipment("ORD-X", {
      fulfillmentStatus: "PROCESSING",
    });
    expect(result).toEqual({ ok: false, error: "Order tidak ditemukan." });
  });

  it("only allows shipment updates after payment", async () => {
    orderMock.findUnique.mockResolvedValue(orderRow({ status: "PENDING" }));
    const result = await updateOrderShipment("ORD-1", {
      fulfillmentStatus: "PROCESSING",
    });
    expect(result.ok).toBe(false);
  });

  it("rejects moving fulfillment status backwards", async () => {
    orderMock.findUnique.mockResolvedValue(
      orderRow({
        fulfillmentStatus: "DELIVERED",
        shippingCourier: "JNE",
        trackingNumber: "JNE123",
        shippedAt: createdAt,
        deliveredAt: createdAt,
      }),
    );
    const result = await updateOrderShipment("ORD-1", {
      fulfillmentStatus: "SHIPPED",
      shippingCourier: "JNE",
      trackingNumber: "JNE123",
    });
    expect(result.ok).toBe(false);
    expect(orderMock.updateMany).not.toHaveBeenCalled();
  });

  it("requires courier and tracking number when shipping or delivering", async () => {
    orderMock.findUnique.mockResolvedValue(
      orderRow({ fulfillmentStatus: "PROCESSING" }),
    );
    const result = await updateOrderShipment("ORD-1", {
      fulfillmentStatus: "SHIPPED",
      shippingCourier: "JNE",
      trackingNumber: "",
    });
    expect(result.ok).toBe(false);
    expect(orderMock.updateMany).not.toHaveBeenCalled();
  });

  it("moves PROCESSING to SHIPPED and records shippedAt", async () => {
    mockExisting({ fulfillmentStatus: "PROCESSING" }, {
      fulfillmentStatus: "SHIPPED",
      shippingCourier: "DHL",
      trackingNumber: "1234567890",
    });
    const result = await updateOrderShipment("ORD-1", {
      fulfillmentStatus: "SHIPPED",
      shippingCourier: "DHL",
      trackingNumber: "1234567890",
    });
    expect(result.ok).toBe(true);
    const update = orderMock.updateMany.mock.calls[0][0];
    expect(update.where).toEqual({
      id: "order-1",
      status: "PAID",
      fulfillmentStatus: "PROCESSING",
    });
    expect(update.data.fulfillmentStatus).toBe("SHIPPED");
    expect(update.data.shippingCourier).toBe("DHL");
    expect(update.data.trackingNumber).toBe("1234567890");
    expect(update.data.shippedAt).toBeInstanceOf(Date);
    expect(update.data.deliveredAt).toBeNull();
  });

  it("rejects the update when a concurrent change wins", async () => {
    orderMock.findUnique.mockResolvedValue(
      orderRow({ fulfillmentStatus: "PROCESSING" }),
    );
    orderMock.updateMany.mockResolvedValue({ count: 0 });
    const result = await updateOrderShipment("ORD-1", {
      fulfillmentStatus: "SHIPPED",
      shippingCourier: "DHL",
      trackingNumber: "1234567890",
    });
    expect(result.ok).toBe(false);
    expect(orderMock.findUnique).toHaveBeenCalledTimes(1);
  });

  it("keeps shippedAt and records deliveredAt when delivering", async () => {
    const shippedAt = new Date("2026-12-02T00:00:00Z");
    mockExisting(
      {
        fulfillmentStatus: "SHIPPED",
        shippingCourier: "JNE",
        trackingNumber: "JNE123",
        shippedAt,
      },
      {
        fulfillmentStatus: "DELIVERED",
        shippedAt,
        deliveredAt: new Date("2026-12-03T00:00:00Z"),
      },
    );
    const result = await updateOrderShipment("ORD-1", {
      fulfillmentStatus: "DELIVERED",
      shippingCourier: "JNE",
      trackingNumber: "JNE123",
    });
    expect(result.ok).toBe(true);
    const update = orderMock.updateMany.mock.calls[0][0];
    expect(update.data.shippedAt).toBe(shippedAt);
    expect(update.data.deliveredAt).toBeInstanceOf(Date);
  });
});

describe("paid order totals", () => {
  it("keeps IDR and USD totals separate", async () => {
    orderMock.groupBy.mockResolvedValue([
      { currency: "IDR", _sum: { amount: 500000, paymentAmount: 500000 } },
      { currency: "USD", _sum: { amount: 700000, paymentAmount: 4321 } },
    ]);
    await expect(getPaidOrderTotalsByUserId("user-1")).resolves.toEqual({
      idr: 500000,
      usdCents: 4321,
    });
  });

  it("returns no latest order when the user has none", async () => {
    orderMock.findFirst.mockResolvedValue(null);
    await expect(getLatestOrderByUserId("user-1")).resolves.toBeNull();
  });
});
