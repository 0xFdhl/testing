import type { FulfillmentStatus } from "@/lib/shipping";

export type ShipmentTimelineInput = {
  status: string;
  fulfillmentStatus: FulfillmentStatus;
  createdAt: Date;
  paidAt?: Date | null;
  shippedAt?: Date | null;
  deliveredAt?: Date | null;
};

export type TimelineStep = {
  key: string;
  label: string;
  date?: Date | null;
  done: boolean;
};

export function buildShipmentTimeline(
  order: ShipmentTimelineInput,
): TimelineStep[] {
  const fulfillment = order.fulfillmentStatus;
  const paid = order.status === "PAID";
  const shipped = fulfillment === "SHIPPED" || fulfillment === "DELIVERED";
  const delivered = fulfillment === "DELIVERED";
  const processing = fulfillment === "PROCESSING" || shipped || delivered;

  return [
    {
      key: "ordered",
      label: "Pesanan dibuat",
      date: order.createdAt,
      done: true,
    },
    {
      key: "paid",
      label: "Pembayaran diterima",
      date: order.paidAt,
      done: paid,
    },
    {
      key: "processing",
      label: "Sedang diproses",
      done: paid && processing,
    },
    {
      key: "shipped",
      label: "Dikirim",
      date: order.shippedAt,
      done: paid && shipped,
    },
    {
      key: "delivered",
      label: "Diterima",
      date: order.deliveredAt,
      done: paid && delivered,
    },
  ];
}

/**
 * Indeks tahap yang sedang berjalan = tahap terakhir yang sudah selesai.
 * Tahap setelahnya ditampilkan sebagai belum tercapai, bukan "sedang berlangsung".
 */
export function getCurrentTimelineIndex(steps: TimelineStep[]): number {
  return steps.reduce(
    (lastDone, step, index) => (step.done ? index : lastDone),
    -1,
  );
}
