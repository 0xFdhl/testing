import "server-only";
import { logger } from "@/lib/logger";
import { transitionOrderStatus } from "@/lib/orders";
import { reconcilePayment } from "@/lib/payments/reconcile";
import { prisma } from "@/lib/prisma";
import { purgeOldWebhookEvents } from "@/lib/webhook-retention";

/** Reconcile attached invoices after this delay (lost webhook / browser closed). */
export const PENDING_RECONCILE_AFTER_MS = 10 * 60 * 1000;
/**
 * Orders whose gateway invoice was never attached can be expired safely after
 * the provider invoice/session lifetime (24h) plus a grace window.
 */
export const PENDING_NO_INVOICE_TTL_MS = 26 * 60 * 60 * 1000;
const MAX_ORDERS_PER_RUN = 100;

export type MaintenanceSummary = {
  reconciled: number;
  expiredNoInvoice: number;
  reconcileErrors: number;
  purgedWebhooks: number;
};

export async function runMaintenance(
  now: Date = new Date(),
): Promise<MaintenanceSummary> {
  const summary: MaintenanceSummary = {
    reconciled: 0,
    expiredNoInvoice: 0,
    reconcileErrors: 0,
    purgedWebhooks: 0,
  };

  const staleBefore = new Date(now.getTime() - PENDING_RECONCILE_AFTER_MS);
  const noInvoiceCutoff = new Date(now.getTime() - PENDING_NO_INVOICE_TTL_MS);
  const pendingOrders = await prisma.order.findMany({
    where: { status: "PENDING", createdAt: { lt: staleBefore } },
    orderBy: { createdAt: "asc" },
    take: MAX_ORDERS_PER_RUN,
    select: {
      externalId: true,
      gatewayInvoiceId: true,
      createdAt: true,
    },
  });

  for (const order of pendingOrders) {
    if (order.gatewayInvoiceId) {
      try {
        const status = await reconcilePayment(order.externalId);
        if (status !== "PENDING") summary.reconciled += 1;
      } catch (error) {
        summary.reconcileErrors += 1;
        logger.warn("maintenance reconcile failed", {
          externalId: order.externalId,
          err: String(error),
        });
      }
      continue;
    }

    if (order.createdAt <= noInvoiceCutoff) {
      try {
        const changed = await transitionOrderStatus(
          order.externalId,
          "PENDING",
          "EXPIRED",
          { expiredAt: now },
        );
        if (changed) summary.expiredNoInvoice += 1;
      } catch (error) {
        summary.reconcileErrors += 1;
        logger.warn("maintenance expire failed", {
          externalId: order.externalId,
          err: String(error),
        });
      }
    }
  }

  summary.purgedWebhooks = await purgeOldWebhookEvents();
  await prisma.authThrottle.deleteMany({
    where: { resetAt: { lt: now } },
  });

  logger.info("maintenance completed", summary);
  return summary;
}
