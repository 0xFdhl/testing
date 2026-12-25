import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  orderFindMany: vi.fn(),
  throttleDeleteMany: vi.fn(),
  transition: vi.fn(),
  reconcile: vi.fn(),
  purge: vi.fn(),
  loggerInfo: vi.fn(),
  loggerWarn: vi.fn(),
}));

vi.mock("@/lib/prisma", () => ({
  prisma: {
    order: { findMany: mocks.orderFindMany },
    authThrottle: { deleteMany: mocks.throttleDeleteMany },
  },
}));
vi.mock("@/lib/orders", () => ({
  transitionOrderStatus: mocks.transition,
}));
vi.mock("@/lib/payments/reconcile", () => ({
  reconcilePayment: mocks.reconcile,
}));
vi.mock("@/lib/webhook-retention", () => ({
  purgeOldWebhookEvents: mocks.purge,
}));
vi.mock("@/lib/logger", () => ({
  logger: { info: mocks.loggerInfo, warn: mocks.loggerWarn },
}));

import {
  PENDING_NO_INVOICE_TTL_MS,
  PENDING_RECONCILE_AFTER_MS,
  runMaintenance,
} from "./maintenance";

const now = new Date("2026-12-20T03:00:00Z");

beforeEach(() => {
  for (const mock of Object.values(mocks)) mock.mockReset();
  mocks.orderFindMany.mockResolvedValue([]);
  mocks.throttleDeleteMany.mockResolvedValue({ count: 0 });
  mocks.purge.mockResolvedValue(0);
});

describe("runMaintenance", () => {
  it("reconciles stale attached invoices and expires old no-invoice reservations", async () => {
    const oldNoInvoice = new Date(
      now.getTime() - PENDING_NO_INVOICE_TTL_MS - 60_000,
    );
    mocks.orderFindMany.mockResolvedValue([
      {
        externalId: "ORD-PAID",
        gatewayInvoiceId: "inv-1",
        createdAt: new Date(now.getTime() - 60 * 60_000),
      },
      {
        externalId: "ORD-PENDING",
        gatewayInvoiceId: "inv-2",
        createdAt: new Date(now.getTime() - 60 * 60_000),
      },
      {
        externalId: "ORD-STUCK",
        gatewayInvoiceId: null,
        createdAt: oldNoInvoice,
      },
      {
        externalId: "ORD-RECENT",
        gatewayInvoiceId: null,
        createdAt: new Date(now.getTime() - 60 * 60_000),
      },
    ]);
    mocks.reconcile.mockImplementation(async (externalId: string) =>
      externalId === "ORD-PAID" ? "PAID" : "PENDING",
    );
    mocks.transition.mockResolvedValue(true);
    mocks.purge.mockResolvedValue(4);

    const summary = await runMaintenance(now);

    expect(summary).toEqual({
      reconciled: 1,
      expiredNoInvoice: 1,
      reconcileErrors: 0,
      purgedWebhooks: 4,
    });
    expect(mocks.orderFindMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: {
          status: "PENDING",
          createdAt: {
            lt: new Date(now.getTime() - PENDING_RECONCILE_AFTER_MS),
          },
        },
        take: 100,
      }),
    );
    expect(mocks.reconcile).toHaveBeenCalledTimes(2);
    expect(mocks.reconcile).toHaveBeenCalledWith("ORD-PAID");
    expect(mocks.reconcile).toHaveBeenCalledWith("ORD-PENDING");
    expect(mocks.transition).toHaveBeenCalledTimes(1);
    expect(mocks.transition).toHaveBeenCalledWith(
      "ORD-STUCK",
      "PENDING",
      "EXPIRED",
      { expiredAt: now },
    );
    expect(mocks.throttleDeleteMany).toHaveBeenCalledWith({
      where: { resetAt: { lt: now } },
    });
    expect(mocks.purge).toHaveBeenCalledTimes(1);
  });

  it("counts per-order failures without aborting the run", async () => {
    mocks.orderFindMany.mockResolvedValue([
      {
        externalId: "ORD-ERR-1",
        gatewayInvoiceId: "inv-1",
        createdAt: new Date(now.getTime() - 60 * 60_000),
      },
      {
        externalId: "ORD-ERR-2",
        gatewayInvoiceId: null,
        createdAt: new Date(now.getTime() - PENDING_NO_INVOICE_TTL_MS - 1),
      },
    ]);
    mocks.reconcile.mockRejectedValue(new Error("gateway down"));
    mocks.transition.mockRejectedValue(new Error("stock conflict"));

    const summary = await runMaintenance(now);

    expect(summary).toEqual({
      reconciled: 0,
      expiredNoInvoice: 0,
      reconcileErrors: 2,
      purgedWebhooks: 0,
    });
    expect(mocks.loggerWarn).toHaveBeenCalledTimes(2);
    expect(mocks.purge).toHaveBeenCalledTimes(1);
  });

  it("leaves fresh pending orders untouched", async () => {
    mocks.orderFindMany.mockResolvedValue([]);

    const summary = await runMaintenance(now);

    expect(summary.reconcileErrors).toBe(0);
    expect(mocks.reconcile).not.toHaveBeenCalled();
    expect(mocks.transition).not.toHaveBeenCalled();
  });
});
