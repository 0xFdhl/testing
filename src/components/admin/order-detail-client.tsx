"use client";

import { useActionState, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { ConfirmDialog } from "@/components/admin/confirm-dialog";
import { StatusBadge } from "@/components/admin/status-badge";
import {
  updateOrderStatusAction,
  updateShipmentAction,
  type ActionResult,
} from "@/lib/admin-actions";
import { formatDate } from "@/lib/format-admin";
import { getCountryName } from "@/lib/countries";
import {
  formatOrderAmount,
  formatOrderLineItemAmount,
  getOrderShippingDisplay,
} from "@/lib/format-order";
import type { OrderStatus } from "@/generated/prisma/enums";
import type { FulfillmentStatus, ShippingAddress } from "@/lib/orders";
import { COURIER_OPTIONS, FULFILLMENT_LABELS } from "@/lib/shipping";

type LineItem = {
  productSlug: string;
  productName: string;
  size: string;
  quantity: number;
  unitPrice: number;
  unitPriceMinor?: number;
  image?: string;
};

type OrderDetailProps = {
  order: {
    externalId: string;
    status: OrderStatus;
    amount: number;
    currency: "IDR" | "USD";
    paymentAmount: number | null;
    shippingCost: number;
    customerName: string;
    customerEmail: string;
    customerPhone: string;
    invoiceUrl: string | null;
    xenditInvoiceId: string | null;
    createdAt: string;
    paidAt: string | null;
    expiredAt: string | null;
    cancelledAt: string | null;
    fulfillmentStatus: FulfillmentStatus;
    shippingAddress: ShippingAddress | null;
    shippingCourier: string | null;
    trackingNumber: string | null;
    shippedAt: string | null;
    deliveredAt: string | null;
    lineItems: LineItem[];
  };
};

const statuses: OrderStatus[] = ["PENDING", "PAID", "EXPIRED", "CANCELLED"];
const fulfillmentStatuses: FulfillmentStatus[] = [
  "UNFULFILLED",
  "PROCESSING",
  "SHIPPED",
  "DELIVERED",
];

export function OrderDetailClient({ order }: OrderDetailProps) {
  const [state, formAction, pending] = useActionState<
    ActionResult,
    FormData
  >(updateOrderStatusAction, { success: false });
  const [newStatus, setNewStatus] = useState<OrderStatus>(order.status);
  const [shipState, shipFormAction, shipPending] = useActionState<
    ActionResult,
    FormData
  >(updateShipmentAction, { success: false });
  const [fulfillmentStatus, setFulfillmentStatus] =
    useState<FulfillmentStatus>(order.fulfillmentStatus);
  const [courier, setCourier] = useState(order.shippingCourier ?? "");
  const [trackingNumber, setTrackingNumber] = useState(
    order.trackingNumber ?? "",
  );
  const shippingDisplay = getOrderShippingDisplay(order);

  function handleStatusUpdate() {
    const formData = new FormData();
    formData.set("externalId", order.externalId);
    formData.set("status", newStatus);
    formAction(formData);
  }

  return (
    <div className="space-y-8">
      <div>
        <Link
          href="/admin/orders"
          className="rounded-sm text-sm text-zinc-400 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-zinc-950"
        >
          ← Back to orders
        </Link>
        <div className="mt-2 flex flex-wrap items-center gap-3">
          <h1 className="text-2xl font-semibold text-white">
            {order.externalId}
          </h1>
          <StatusBadge status={order.status} />
          {order.status === "PAID" && (
            <StatusBadge status={order.fulfillmentStatus} />
          )}
        </div>
      </div>

      {state.error && (
        <div className="rounded-lg border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-400">
          {state.error}
        </div>
      )}
      {state.success && (
        <div className="rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-4 py-3 text-sm text-emerald-400">
          Order status updated.
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-2">
        <section className="space-y-4 rounded-xl border border-zinc-800 bg-zinc-900/30 p-6">
          <h2 className="text-lg font-medium text-white">Customer</h2>
          <dl className="space-y-2 text-sm">
            <div className="flex justify-between">
              <dt className="text-zinc-500">Name</dt>
              <dd>{order.customerName}</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-zinc-500">Email</dt>
              <dd>{order.customerEmail}</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-zinc-500">Phone</dt>
              <dd>{order.customerPhone}</dd>
            </div>
          </dl>
        </section>

        <section className="space-y-4 rounded-xl border border-zinc-800 bg-zinc-900/30 p-6">
          <h2 className="text-lg font-medium text-white">Payment</h2>
          <dl className="space-y-2 text-sm">
            <div className="flex justify-between gap-4">
              <dt className="text-zinc-500">Amount</dt>
              <dd>{formatOrderAmount(order)}</dd>
            </div>
            <div className="flex justify-between gap-4">
              <dt className="text-zinc-500">Ongkir</dt>
              <dd>{shippingDisplay.text}</dd>
            </div>
            <div className="flex justify-between gap-4">
              <dt className="text-zinc-500">Invoice</dt>
              <dd>
                {order.invoiceUrl ? (
                  <a
                    href={order.invoiceUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="rounded-sm text-zinc-100 underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-zinc-950"
                  >
                    View invoice
                  </a>
                ) : (
                  "—"
                )}
              </dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-zinc-500">Xendit ID</dt>
              <dd className="font-mono text-xs">{order.xenditInvoiceId ?? "—"}</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-zinc-500">Created</dt>
              <dd>{formatDate(order.createdAt)}</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-zinc-500">Paid at</dt>
              <dd>{formatDate(order.paidAt)}</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-zinc-500">Expired at</dt>
              <dd>{formatDate(order.expiredAt)}</dd>
            </div>
          </dl>
        </section>
      </div>

      <section className="space-y-4 rounded-xl border border-zinc-800 bg-zinc-900/30 p-6">
        <h2 className="text-lg font-medium text-white">Line Items</h2>
        <div className="space-y-3">
          {order.lineItems.map((item, i) => (
            <div
              key={i}
              className="flex items-center gap-4 rounded-lg border border-zinc-800 p-3"
            >
              {item.image?.startsWith("https://") ? (
                <Image
                  src={item.image}
                  alt={item.productName}
                  width={56}
                  height={56}
                  className="h-14 w-14 rounded object-cover"
                />
              ) : (
                <div className="flex h-14 w-14 items-center justify-center rounded bg-zinc-800 text-xs text-zinc-500">
                  N/A
                </div>
              )}
              <div className="flex-1">
                <p className="font-medium text-white">{item.productName}</p>
                <p className="text-sm text-zinc-500">
                  {item.size} × {item.quantity}
                </p>
              </div>
              <p className="text-sm text-zinc-300">
                {formatOrderLineItemAmount(order, item)}
              </p>
            </div>
          ))}
        </div>
      </section>

      <section className="space-y-4 rounded-xl border border-zinc-800 bg-zinc-900/30 p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-lg font-medium text-white">Shipping</h2>
          <StatusBadge status={order.fulfillmentStatus} />
        </div>

        {shipState.error && (
          <div className="rounded-lg border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-400">
            {shipState.error}
          </div>
        )}
        {shipState.success && (
          <div className="rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-4 py-3 text-sm text-emerald-400">
            Shipment updated.
          </div>
        )}

        <div className="grid gap-6 lg:grid-cols-2">
          <div className="space-y-4">
            <div>
              <h3 className="text-sm font-medium text-zinc-300">
                Alamat tujuan
              </h3>
              {order.shippingAddress ? (
                <address className="mt-2 space-y-1 text-sm not-italic text-zinc-300">
                  <p className="font-medium text-white">
                    {order.shippingAddress.recipientName}
                  </p>
                  <p>{order.shippingAddress.phone}</p>
                  <p>{order.shippingAddress.street}</p>
                  {order.shippingAddress.street2 && (
                    <p>{order.shippingAddress.street2}</p>
                  )}
                  <p>
                    {[
                      order.shippingAddress.city,
                      order.shippingAddress.state,
                      order.shippingAddress.postalCode,
                    ]
                      .filter(Boolean)
                      .join(", ")}
                  </p>
                  <p>{getCountryName(order.shippingAddress.country)}</p>
                  {order.shippingAddress.notes && (
                    <p className="text-zinc-500">
                      Catatan: {order.shippingAddress.notes}
                    </p>
                  )}
                </address>
              ) : (
                <p className="mt-2 text-sm text-zinc-500">
                  Alamat pengiriman tidak tersedia untuk order lama.
                </p>
              )}
            </div>
            <dl className="space-y-2 text-sm">
              <div className="flex justify-between gap-4">
                <dt className="text-zinc-500">Kurir</dt>
                <dd>{order.shippingCourier ?? "—"}</dd>
              </div>
              <div className="flex justify-between gap-4">
                <dt className="text-zinc-500">No. Resi</dt>
                <dd className="font-mono text-xs">
                  {order.trackingNumber ?? "—"}
                </dd>
              </div>
              <div className="flex justify-between gap-4">
                <dt className="text-zinc-500">Dikirim</dt>
                <dd>{formatDate(order.shippedAt)}</dd>
              </div>
              <div className="flex justify-between gap-4">
                <dt className="text-zinc-500">Diterima</dt>
                <dd>{formatDate(order.deliveredAt)}</dd>
              </div>
            </dl>
          </div>

          <form action={shipFormAction} className="space-y-3">
            <input type="hidden" name="externalId" value={order.externalId} />
            <label className="block space-y-1.5">
              <span className="text-sm text-zinc-400">Status pengiriman</span>
              <select
                name="fulfillmentStatus"
                value={fulfillmentStatus}
                onChange={(e) =>
                  setFulfillmentStatus(e.target.value as FulfillmentStatus)
                }
                disabled={order.status !== "PAID" || shipPending}
                className="block w-full rounded-lg border border-zinc-700 bg-zinc-950 px-3 py-2 text-sm text-white outline-none focus:border-zinc-500 focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-zinc-950 disabled:opacity-50"
              >
                {fulfillmentStatuses.map((s) => (
                  <option key={s} value={s}>
                    {FULFILLMENT_LABELS[s]}
                  </option>
                ))}
              </select>
            </label>
            <label className="block space-y-1.5">
              <span className="text-sm text-zinc-400">Kurir</span>
              <input
                name="shippingCourier"
                list="courier-options"
                value={courier}
                onChange={(e) => setCourier(e.target.value)}
                disabled={order.status !== "PAID" || shipPending}
                placeholder="JNE / J&T / SiCepat ..."
                className="block w-full rounded-lg border border-zinc-700 bg-zinc-950 px-3 py-2 text-sm text-white outline-none focus:border-zinc-500 focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-zinc-950 disabled:opacity-50"
              />
              <datalist id="courier-options">
                {COURIER_OPTIONS.map((c) => (
                  <option key={c} value={c} />
                ))}
              </datalist>
            </label>
            <label className="block space-y-1.5">
              <span className="text-sm text-zinc-400">Nomor resi</span>
              <input
                name="trackingNumber"
                value={trackingNumber}
                onChange={(e) => setTrackingNumber(e.target.value)}
                disabled={order.status !== "PAID" || shipPending}
                placeholder="Contoh: JNE1234567890"
                className="block w-full rounded-lg border border-zinc-700 bg-zinc-950 px-3 py-2 text-sm text-white outline-none focus:border-zinc-500 focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-zinc-950 disabled:opacity-50"
              />
            </label>
            {order.status !== "PAID" && (
              <p className="text-xs text-zinc-500">
                Pengiriman hanya bisa diproses setelah pembayaran PAID.
              </p>
            )}
            <button
              type="submit"
              disabled={order.status !== "PAID" || shipPending}
              className="rounded-lg bg-white px-4 py-2 text-sm font-medium text-zinc-900 hover:bg-zinc-100 disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-zinc-950"
            >
              {shipPending ? "Menyimpan…" : "Simpan pengiriman"}
            </button>
          </form>
        </div>
      </section>

      <section className="rounded-xl border border-zinc-800 bg-zinc-900/30 p-6">
        <h2 className="mb-4 text-lg font-medium text-white">Manual Status Override</h2>
        <div className="flex flex-wrap items-end gap-3">
          <label className="space-y-1.5">
            <span className="text-sm text-zinc-400">New status</span>
            <select
              value={newStatus}
              onChange={(e) => setNewStatus(e.target.value as OrderStatus)}
              className="block rounded-lg border border-zinc-700 bg-zinc-950 px-3 py-2 text-sm text-white outline-none focus:border-zinc-500 focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-zinc-950"
            >
              {statuses.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          </label>
          <ConfirmDialog
            title="Update order status"
            description="Are you sure you want to manually override this order's status?"
            confirmLabel="Update status"
            onConfirm={handleStatusUpdate}
            trigger={
              <button
                type="button"
                disabled={pending || newStatus === order.status}
                className="rounded-lg bg-white px-4 py-2 text-sm font-medium text-zinc-900 hover:bg-zinc-100 disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-zinc-950"
              >
                {pending ? "Updating…" : "Update status"}
              </button>
            }
          />
        </div>
      </section>
    </div>
  );
}
