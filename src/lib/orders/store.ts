import { prisma } from "@/lib/prisma";
import { emitOrderNotification, notificationEventForStatus } from "@/lib/notifications/emit";
import type { Order, ShippingAddress, UpdateOrderInput, UpdateShipmentInput } from "./types";
import { addItemsToStock, getRestockLineItems } from "./stock";
import { canTransitionFulfillment, type FulfillmentStatus } from "@/lib/shipping";

function normalizeShippingAddress(raw: unknown): ShippingAddress | undefined {
  if (!raw || typeof raw !== "object") return undefined;
  const data = raw as Record<string, unknown>;
  if (typeof data.recipientName !== "string" && typeof data.street !== "string") {
    return undefined;
  }
  const legacyProvince = typeof data.province === "string" ? data.province : undefined;
  const country = typeof data.country === "string" ? data.country : "ID";
  return {
    recipientName: typeof data.recipientName === "string" ? data.recipientName : "",
    phone: typeof data.phone === "string" ? data.phone : "",
    street: typeof data.street === "string" ? data.street : "",
    ...(typeof data.street2 === "string" && data.street2
      ? { street2: data.street2 }
      : {}),
    city: typeof data.city === "string" ? data.city : "",
    state:
      typeof data.state === "string"
        ? data.state
        : (legacyProvince ?? ""),
    ...(typeof data.postalCode === "string" && data.postalCode
      ? { postalCode: data.postalCode }
      : {}),
    country: country === "Indonesia" ? "ID" : country,
    ...(typeof data.notes === "string" && data.notes ? { notes: data.notes } : {}),
  };
}

function toOrder(row: { externalId: string; userId: string | null; xenditInvoiceId: string | null; gatewayInvoiceId: string | null; invoiceUrl: string | null; provider: string; currency: string; status: string; lineItems: unknown; amount: number; paymentAmount: number | null; shippingCost: number; customerName: string; customerEmail: string; customerPhone: string; fulfillmentStatus: string; shippingAddress: unknown; shippingCourier: string | null; trackingNumber: string | null; shippedAt: Date | null; deliveredAt: Date | null; createdAt: Date; paidAt: Date | null; expiredAt: Date | null; cancelledAt: Date | null }): Order {
  return {
    externalId: row.externalId,
    userId: row.userId ?? undefined,
    xenditInvoiceId: row.xenditInvoiceId ?? undefined,
    gatewayInvoiceId: row.gatewayInvoiceId ?? undefined,
    invoiceUrl: row.invoiceUrl ?? undefined,
    provider: row.provider as Order["provider"],
    currency: row.currency as Order["currency"],
    status: row.status as Order["status"],
    lineItems: row.lineItems as Order["lineItems"],
    amount: row.amount,
    paymentAmount: row.paymentAmount ?? undefined,
    shippingCost: row.shippingCost,
    customerName: row.customerName,
    customerEmail: row.customerEmail,
    customerPhone: row.customerPhone,
    fulfillmentStatus: row.fulfillmentStatus as Order["fulfillmentStatus"],
    shippingAddress: normalizeShippingAddress(row.shippingAddress),
    shippingCourier: row.shippingCourier ?? undefined,
    trackingNumber: row.trackingNumber ?? undefined,
    shippedAt: row.shippedAt ?? undefined,
    deliveredAt: row.deliveredAt ?? undefined,
    createdAt: row.createdAt,
    paidAt: row.paidAt ?? undefined,
    expiredAt: row.expiredAt ?? undefined,
    cancelledAt: row.cancelledAt ?? undefined,
  };
}

export async function getOrderByExternalId(
  externalId: string,
  userId?: string,
): Promise<Order | null> {
  const row = await prisma.order.findFirst({
    where: userId ? { externalId, userId } : { externalId },
  });
  if (!row) return null;
  return toOrder(row);
}

export async function transitionOrderStatus(
  externalId: string,
  from: Order["status"],
  to: Order["status"],
  patch: Partial<UpdateOrderInput> = {},
  userId?: string,
): Promise<boolean> {
  const data: Record<string, unknown> = { status: to };
  if (to !== "PENDING") data.checkoutKey = null;
  if (patch.paidAt) data.paidAt = patch.paidAt;
  if (patch.expiredAt) data.expiredAt = patch.expiredAt;
  if (patch.cancelledAt) data.cancelledAt = patch.cancelledAt;

  const shouldRestoreStock =
    from === "PENDING" && (to === "CANCELLED" || to === "EXPIRED");

  const transitionedOrder = await prisma.$transaction(
    async (tx) => {
      const order = await tx.order.findFirst({
        where: {
          externalId,
          status: from,
          ...(userId ? { userId } : {}),
        },
      });
      if (!order) return null;

      const result = await tx.order.updateMany({
        where: { id: order.id, status: from },
        data,
      });
      if (result.count === 0) return null;

      if (shouldRestoreStock) {
        const items = getRestockLineItems(order.lineItems);
        const byProduct = new Map<string, typeof items>();
        for (const item of items) {
          const existing = byProduct.get(item.productSlug) ?? [];
          existing.push(item);
          byProduct.set(item.productSlug, existing);
        }

        for (const [productSlug, productItems] of byProduct) {
          const product = await tx.product.findUnique({ where: { slug: productSlug } });
          if (!product) continue;
          const nextStock = addItemsToStock(
            product.stock as Record<string, number>,
            productItems,
          );
          const restored = await tx.product.updateMany({
            where: { id: product.id, updatedAt: product.updatedAt },
            data: { stock: nextStock },
          });
          if (restored.count === 0) {
            throw new Error(`Stock changed while restoring ${productSlug}`);
          }
        }
      }

      return order;
    },
    { isolationLevel: "Serializable" },
  );
  if (!transitionedOrder) return false;

  const event = notificationEventForStatus(to);
  if (event) {
    await emitOrderNotification(
      {
        externalId: transitionedOrder.externalId,
        userId: transitionedOrder.userId ?? undefined,
        customerName: transitionedOrder.customerName,
        amount: transitionedOrder.amount,
        currency: transitionedOrder.currency as Order["currency"],
        paymentAmount: transitionedOrder.paymentAmount,
        status: to,
      },
      event,
    );
  }

  return true;
}

export async function getOrdersByUserId(
  userId: string,
  limit = 20,
  offset = 0,
): Promise<{ orders: Order[]; total: number }> {
  const [rows, total] = await Promise.all([
    prisma.order.findMany({
      where: { userId },
      orderBy: { createdAt: "desc" },
      take: limit,
      skip: offset,
    }),
    prisma.order.count({ where: { userId } }),
  ]);
  return { orders: rows.map(toOrder), total };
}

export type PaidOrderTotals = {
  idr: number;
  usdCents: number;
};

export async function getPaidOrderTotalsByUserId(
  userId: string,
): Promise<PaidOrderTotals> {
  const rows = await prisma.order.groupBy({
    by: ["currency"],
    where: { userId, status: "PAID" },
    _sum: { amount: true, paymentAmount: true },
  });
  const totals: PaidOrderTotals = { idr: 0, usdCents: 0 };
  for (const row of rows) {
    if (row.currency === "USD") {
      totals.usdCents += row._sum.paymentAmount ?? 0;
    } else {
      totals.idr += row._sum.amount ?? 0;
    }
  }
  return totals;
}

export async function getLatestOrderByUserId(userId: string): Promise<Order | null> {
  const row = await prisma.order.findFirst({
    where: { userId },
    orderBy: { createdAt: "desc" },
  });
  return row ? toOrder(row) : null;
}

export async function updateOrderShipment(
  externalId: string,
  input: UpdateShipmentInput,
): Promise<{ ok: true; order: Order } | { ok: false; error: string }> {
  const existing = await prisma.order.findUnique({ where: { externalId } });
  if (!existing) return { ok: false, error: "Order tidak ditemukan." };
  if (existing.status !== "PAID") {
    return { ok: false, error: "Order harus berstatus PAID sebelum bisa diproses pengirimannya." };
  }

  const status = input.fulfillmentStatus;
  if (
    !canTransitionFulfillment(
      existing.fulfillmentStatus as FulfillmentStatus,
      status,
    )
  ) {
    return {
      ok: false,
      error: "Status pengiriman tidak bisa dimundurkan ke tahap sebelumnya.",
    };
  }
  const courier = input.shippingCourier?.trim() || null;
  const trackingNumber = input.trackingNumber?.trim() || null;

  if (status === "SHIPPED" || status === "DELIVERED") {
    if (!courier || !trackingNumber) {
      return { ok: false, error: "Kurir dan nomor resi wajib diisi untuk status SHIPPED/DELIVERED." };
    }
  }

  const now = new Date();
  const data: {
    fulfillmentStatus: typeof status;
    shippingCourier: string | null;
    trackingNumber: string | null;
    shippedAt: Date | null;
    deliveredAt: Date | null;
  } = {
    fulfillmentStatus: status,
    shippingCourier: courier,
    trackingNumber,
    shippedAt: existing.shippedAt,
    deliveredAt: existing.deliveredAt,
  };

  if (status === "UNFULFILLED") {
    data.shippingCourier = null;
    data.trackingNumber = null;
    data.shippedAt = null;
    data.deliveredAt = null;
  } else if (status === "PROCESSING") {
    data.shippedAt = null;
    data.deliveredAt = null;
  } else if (status === "SHIPPED") {
    data.shippedAt = existing.shippedAt ?? now;
    data.deliveredAt = null;
  } else if (status === "DELIVERED") {
    data.shippedAt = existing.shippedAt ?? now;
    data.deliveredAt = existing.deliveredAt ?? now;
  }

  // Optimistic guard: reject the write if payment or fulfillment changed since read.
  const updated = await prisma.order.updateMany({
    where: {
      id: existing.id,
      status: "PAID",
      fulfillmentStatus: existing.fulfillmentStatus,
    },
    data,
  });
  if (updated.count !== 1) {
    return {
      ok: false,
      error: "Status pengiriman sudah berubah. Muat ulang halaman lalu coba lagi.",
    };
  }
  const row = await prisma.order.findUnique({ where: { id: existing.id } });
  if (!row) return { ok: false, error: "Order tidak ditemukan." };
  return { ok: true, order: toOrder(row) };
}
