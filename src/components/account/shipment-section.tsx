import type { Order } from "@/lib/orders";
import type { FulfillmentStatus } from "@/lib/shipping";
import {
  FULFILLMENT_BADGE_STYLES,
  FULFILLMENT_LABELS,
  getTrackingUrl,
} from "@/lib/shipping";
import { formatDate } from "@/lib/format-admin";
import { getCountryName } from "@/lib/countries";
import {
  buildShipmentTimeline,
  getCurrentTimelineIndex,
} from "@/lib/shipment-timeline";
import { cn } from "@/lib/utils";

export function ShipmentBadge({ status }: { status: FulfillmentStatus }) {
  return (
    <span
      className={cn(
        "inline-flex shrink-0 rounded-full px-2.5 py-0.5 text-[11px] font-semibold tracking-wide",
        FULFILLMENT_BADGE_STYLES[status],
      )}
    >
      {FULFILLMENT_LABELS[status]}
    </span>
  );
}

export function ShipmentSection({ order }: { order: Order }) {
  const steps = buildShipmentTimeline(order);
  const currentIndex = getCurrentTimelineIndex(steps);
  const trackingUrl = getTrackingUrl(order.shippingCourier, order.trackingNumber);
  const address = order.shippingAddress;

  return (
    <div className="space-y-8">
      <section>
        <h2 className="text-sm font-semibold tracking-[0.2em] text-black/45 uppercase">
          Status pengiriman
        </h2>

        {order.status !== "PAID" ? (
          <div className="mt-4 rounded-md border border-amber-600/30 bg-amber-50 px-4 py-3 text-sm text-amber-950">
            Info pengiriman akan muncul setelah pembayaran berhasil.
          </div>
        ) : (
          <ol className="mt-5 space-y-0">
            {steps.map((step, index) => {
              const isCurrent = currentIndex === index;
              return (
                <li key={step.key} className="flex gap-4">
                  <div className="flex flex-col items-center">
                    <span
                      className={cn(
                        "flex h-5 w-5 shrink-0 items-center justify-center rounded-full border-2 text-[10px] font-bold",
                        step.done
                          ? "border-black bg-black text-white"
                          : isCurrent
                            ? "border-black bg-white text-black"
                            : "border-zinc-300 bg-white text-transparent",
                      )}
                    >
                      ✓
                    </span>
                    {index < steps.length - 1 && (
                      <span
                        className={cn(
                          "w-0.5 flex-1",
                          step.done ? "bg-black" : "bg-zinc-200",
                        )}
                      />
                    )}
                  </div>
                  <div className="flex-1 pb-6">
                    <p
                      className={cn(
                        "text-sm font-medium",
                        step.done || isCurrent ? "text-black" : "text-black/35",
                      )}
                    >
                      {step.label}
                    </p>
                    <p className="mt-0.5 text-xs text-black/45">
                      {step.date
                        ? formatDate(step.date)
                        : step.done || isCurrent
                          ? isCurrent
                            ? "Sedang berlangsung"
                            : "Selesai"
                          : "—"}
                    </p>
                  </div>
                </li>
              );
            })}
          </ol>
        )}
      </section>

      {order.status === "PAID" && (
        <section className="rounded-lg border border-zinc-200 p-4 sm:p-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-sm font-bold text-black">Info paket</h3>
            <ShipmentBadge status={order.fulfillmentStatus} />
          </div>

          {order.shippingCourier || order.trackingNumber ? (
            <dl className="mt-4 space-y-2 text-sm">
              <div className="flex justify-between gap-4">
                <dt className="text-black/45">Kurir</dt>
                <dd className="text-right font-medium text-black">
                  {order.shippingCourier ?? "—"}
                </dd>
              </div>
              <div className="flex justify-between gap-4">
                <dt className="text-black/45">No. resi</dt>
                <dd className="text-right font-mono text-xs text-black">
                  {order.trackingNumber ?? "—"}
                </dd>
              </div>
              {order.shippedAt && (
                <div className="flex justify-between gap-4">
                  <dt className="text-black/45">Tanggal kirim</dt>
                  <dd className="text-right text-black">
                    {formatDate(order.shippedAt)}
                  </dd>
                </div>
              )}
              {order.deliveredAt && (
                <div className="flex justify-between gap-4">
                  <dt className="text-black/45">Tanggal diterima</dt>
                  <dd className="text-right text-black">
                    {formatDate(order.deliveredAt)}
                  </dd>
                </div>
              )}
            </dl>
          ) : (
            <p className="mt-3 text-sm text-black/55">
              {order.fulfillmentStatus === "PROCESSING"
                ? "Pesanan sedang dikemas dan disiapkan untuk dikirim."
                : "Nomor resi belum tersedia. Kami akan update setelah paket diserahkan ke kurir."}
            </p>
          )}

          {trackingUrl && (
            <a
              href={trackingUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-4 inline-flex h-10 items-center rounded-md border border-black px-5 text-sm font-medium text-black transition-colors hover:bg-black hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-black focus-visible:ring-offset-2 focus-visible:ring-offset-white"
            >
              lacak paket
            </a>
          )}
        </section>
      )}

      {address && (
        <section className="rounded-lg border border-zinc-200 p-4 sm:p-5">
          <h3 className="text-sm font-bold text-black">Alamat pengiriman</h3>
          <address className="mt-3 space-y-1 text-sm not-italic text-black/70">
            <p className="font-medium text-black">{address.recipientName}</p>
            <p>{address.phone}</p>
            <p>{address.street}</p>
            {address.street2 && <p>{address.street2}</p>}
            <p>
              {[address.city, address.state, address.postalCode]
                .filter(Boolean)
                .join(", ")}
            </p>
            <p>{getCountryName(address.country)}</p>
            {address.notes && (
              <p className="text-black/45">Catatan: {address.notes}</p>
            )}
          </address>
        </section>
      )}
    </div>
  );
}
