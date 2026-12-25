import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { Navbar } from "@/components/layout/navbar";
import { ShipmentBadge, ShipmentSection } from "@/components/account/shipment-section";
import { auth } from "@/lib/next-auth";
import { getOrderByExternalId } from "@/lib/orders";
import { formatDate } from "@/lib/format-admin";
import {
  formatOrderAmount,
  formatOrderLineItemAmount,
  getOrderShippingDisplay,
} from "@/lib/format-order";

export const metadata: Metadata = {
  title: "Detail Order",
  robots: { index: false, follow: false },
};

const statusStyles: Record<string, string> = {
  PENDING: "bg-amber-100 text-amber-700",
  PAID: "bg-green-100 text-green-700",
  EXPIRED: "bg-red-100 text-red-700",
  CANCELLED: "bg-zinc-100 text-zinc-500",
};

const statusLabels: Record<string, string> = {
  PENDING: "Menunggu pembayaran",
  PAID: "Pembayaran berhasil",
  EXPIRED: "Kedaluwarsa",
  CANCELLED: "Dibatalkan",
};

type Props = {
  params: Promise<{ externalId: string }>;
};

export default async function AccountOrderDetailPage({ params }: Props) {
  const { externalId } = await params;
  const session = await auth();
  if (!session?.user?.id) {
    redirect(
      `/login?callbackUrl=${encodeURIComponent(`/account/orders/${externalId}`)}`,
    );
  }

  const order = await getOrderByExternalId(externalId, session.user.id);
  if (!order) notFound();
  const shippingDisplay = getOrderShippingDisplay(order);

  return (
    <main id="main-content" className="min-h-screen bg-white">
      <Navbar variant="solid" layout="shop" />

      <div className="mx-auto max-w-3xl px-4 pt-[calc(var(--site-header-height)+1.5rem)] pb-16 sm:px-6 sm:pb-20 md:px-10 md:pt-[calc(var(--site-header-height-md)+2rem)]">
        <Link
          href="/account"
          className="text-sm text-black/45 transition-colors hover:text-black"
        >
          ← Kembali ke akun
        </Link>

        <div className="mt-4 flex flex-wrap items-center gap-2.5">
          <h1 className="font-mono text-lg font-bold break-all text-black sm:text-xl">
            {order.externalId}
          </h1>
          <span
            className={`inline-flex shrink-0 rounded-full px-2.5 py-0.5 text-[11px] font-semibold uppercase tracking-wider ${statusStyles[order.status] ?? "bg-zinc-100 text-zinc-500"}`}
          >
            {statusLabels[order.status] ?? order.status}
          </span>
          {order.status === "PAID" && (
            <ShipmentBadge status={order.fulfillmentStatus} />
          )}
        </div>
        <p className="mt-1 text-xs text-black/45">
          Dibuat {formatDate(order.createdAt)}
        </p>

        <div className="mt-8 space-y-8">
          <ShipmentSection order={order} />

          <section>
            <h2 className="text-sm font-semibold tracking-[0.2em] text-black/45 uppercase">
              Item pesanan
            </h2>
            <ul className="mt-4 divide-y divide-zinc-200 border-y border-zinc-200">
              {order.lineItems.map((item, index) => (
                <li
                  key={`${item.productSlug}-${item.size}-${index}`}
                  className="flex items-start justify-between gap-4 py-3.5"
                >
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-black">
                      {item.productName}
                    </p>
                    <p className="mt-0.5 text-xs text-black/45">
                      Size {item.size} · Qty {item.quantity}
                    </p>
                  </div>
                  <p className="shrink-0 text-sm font-semibold text-black">
                    {formatOrderLineItemAmount(order, item)}
                  </p>
                </li>
              ))}
            </ul>
            <div className="flex justify-between border-b border-zinc-200 py-3.5 text-sm">
              <span className="font-medium text-black/55">Ongkir</span>
              <span className="font-medium text-black">
                {shippingDisplay.text}
              </span>
            </div>
            <div className="flex justify-between border-b border-zinc-200 py-3.5 text-sm">
              <span className="font-medium text-black/55">Total</span>
              <span className="text-base font-bold text-black">
                {formatOrderAmount(order)}
              </span>
            </div>
            {order.currency === "USD" && (
              <p className="mt-2 text-xs text-black/45">
                Order ini ditagih dalam USD. Harga katalog dikonversi saat
                checkout.
              </p>
            )}
          </section>

          <section className="rounded-lg border border-zinc-200 p-4 text-sm sm:p-5">
            <h2 className="text-sm font-bold text-black">Data pembeli</h2>
            <dl className="mt-3 space-y-2">
              <div className="flex justify-between gap-4">
                <dt className="text-black/45">Nama</dt>
                <dd className="text-right text-black">{order.customerName}</dd>
              </div>
              <div className="flex justify-between gap-4">
                <dt className="text-black/45">Email</dt>
                <dd className="text-right break-all text-black">
                  {order.customerEmail}
                </dd>
              </div>
              <div className="flex justify-between gap-4">
                <dt className="text-black/45">No. HP</dt>
                <dd className="text-right text-black">{order.customerPhone}</dd>
              </div>
            </dl>
          </section>

          <div className="flex flex-wrap gap-3">
            <Link
              href={`/checkout/success?order=${encodeURIComponent(order.externalId)}`}
              className="inline-flex h-11 items-center rounded-md bg-black px-6 text-sm font-medium text-white lowercase transition-opacity hover:opacity-85"
            >
              status pembayaran
            </Link>
            <Link
              href="/shop"
              className="inline-flex h-11 items-center rounded-md border border-black/25 px-6 text-sm font-medium text-black transition-colors hover:border-black"
            >
              kembali ke shop
            </Link>
          </div>
        </div>
      </div>
    </main>
  );
}
