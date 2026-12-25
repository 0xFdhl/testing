"use client";

import Image from "next/image";
import Link from "next/link";
import { useActionState, useEffect, useState } from "react";
import {
  createCartCheckoutOrder,
  type CheckoutActionState,
} from "@/actions/checkout";
import { useCart } from "@/components/cart/cart-provider";
import {
  calculateOrderTotals,
  formatPricingItemAmount,
  formatPricingMinor,
  formatPricingShipping,
} from "@/lib/pricing";
import {
  getShippingCostForCountry,
  type ShippingCosts,
} from "@/lib/shipping-cost";
import { cn } from "@/lib/utils";
import { CheckoutDetailsFields } from "./checkout-details-fields";
import { CheckoutGatewayInfo } from "./gateway-info";

const initialState: CheckoutActionState = { ok: false };

type CartCheckoutFormProps = {
  showPaymentFailed?: boolean;
  shippingCosts: ShippingCosts;
  usdRate: number;
};

export function CartCheckoutForm({
  showPaymentFailed = false,
  shippingCosts,
  usdRate,
}: CartCheckoutFormProps) {
  const { items, clearCart } = useCart();
  const [country, setCountry] = useState("ID");
  const [state, formAction, isPending] = useActionState(
    createCartCheckoutOrder,
    initialState,
  );

  const shippingCost = getShippingCostForCountry(shippingCosts, country);
  const totals = calculateOrderTotals(
    items.map((item) => ({ unitPrice: item.price, quantity: item.quantity })),
    shippingCost,
    country,
    usdRate,
  );

  useEffect(() => {
    if (state.ok && state.redirectUrl) {
      clearCart();
      window.location.href = state.redirectUrl;
    }
  }, [state, clearCart]);

  if (items.length === 0) {
    return (
      <div>
        <p className="text-sm text-black/55">
          Cart kosong. Tambah produk dulu dari shop.
        </p>
        <Link
          href="/shop"
          className="mt-6 inline-flex h-11 items-center rounded-md bg-black px-6 text-sm font-medium text-white lowercase focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-black focus-visible:ring-offset-2 focus-visible:ring-offset-white"
        >
          ke shop
        </Link>
      </div>
    );
  }

  return (
    <form action={formAction} className="space-y-8">
      <input
        type="hidden"
        name="items"
        value={JSON.stringify(
          items.map((item) => ({
            productSlug: item.productSlug,
            size: item.size,
            quantity: item.quantity,
          })),
        )}
      />

      {showPaymentFailed && (
        <div
          role="alert"
          className="rounded-md border border-amber-600/40 bg-amber-50 px-4 py-3 text-sm text-amber-900"
        >
          Pembayaran belum selesai atau dibatalkan. Coba lagi ya bro.
        </div>
      )}

      {state.error && (
        <div
          role="alert"
          className="rounded-md border border-red-600/30 bg-red-50 px-4 py-3 text-sm text-red-800"
        >
          {state.error}
        </div>
      )}

      <div className="space-y-4 border-b border-black/10 pb-8">
        <p className="text-[11px] font-semibold tracking-[0.2em] text-black/45 uppercase">
          Order summary
        </p>
        <ul className="space-y-4">
          {items.map((item) => (
            <li key={item.id} className="flex gap-4">
              <div className="relative h-20 w-16 shrink-0 bg-neutral-100">
                {item.image.startsWith("https://") && (
                  <Image
                    src={item.image}
                    alt={item.productName}
                    fill
                    className="object-contain"
                    sizes="64px"
                  />
                )}
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-sm font-bold tracking-tight text-black uppercase">
                  {item.productName}
                </p>
                <p className="mt-0.5 text-sm text-black/55">
                  Size {item.size} · Qty {item.quantity}
                </p>
                <p className="mt-1 font-semibold text-black">
                  {formatPricingItemAmount(
                    totals.currency,
                    item.price,
                    item.quantity,
                    usdRate,
                  )}
                </p>
              </div>
            </li>
          ))}
        </ul>

        <div className="space-y-2 border-t border-black/10 pt-4 text-sm">
          <div className="flex justify-between gap-4">
            <span className="text-black/55">Subtotal</span>
            <span className="font-medium text-black">
              {formatPricingMinor(
                totals.currency,
                totals.subtotalPaymentMinor,
              )}
            </span>
          </div>
          <div className="flex justify-between gap-4">
            <span className="text-black/55">
              Ongkir ({totals.isInternational ? "Internasional" : "Domestik"})
            </span>
            <span className="font-medium text-black">
              {formatPricingShipping(totals.currency, shippingCost, usdRate)}
            </span>
          </div>
          <div className="flex justify-between gap-4 border-t border-black/10 pt-2 text-base font-bold text-black">
            <span>
              Total{totals.currency === "USD" ? " (estimasi USD)" : ""}
            </span>
            <span>
              {totals.totalPaymentMinor === null
                ? "—"
                : formatPricingMinor(totals.currency, totals.totalPaymentMinor)}
            </span>
          </div>
          {totals.currency === "USD" && (
            <p className="text-xs text-black/45">
              Harga katalog dalam IDR. Total USD adalah estimasi kurs saat ini
              dan ditagih lewat Stripe.
            </p>
          )}
          {shippingCost === null && (
            <p className="text-xs text-red-600">
              Ongkir untuk tujuan ini belum diatur. Hubungi admin sebelum
              checkout.
            </p>
          )}
        </div>
      </div>

      <CheckoutDetailsFields
        country={country}
        onCountryChange={setCountry}
        fieldErrors={state.fieldErrors}
        isPending={isPending}
      />

      <CheckoutGatewayInfo isInternational={totals.isInternational} />

      <button
        type="submit"
        disabled={isPending || shippingCost === null}
        className={cn(
          "h-12 w-full rounded-md bg-black text-sm font-medium tracking-wide text-white lowercase transition-opacity focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-black focus-visible:ring-offset-2 focus-visible:ring-offset-white",
          isPending || shippingCost === null
            ? "cursor-not-allowed opacity-60"
            : "hover:opacity-85",
        )}
      >
        {isPending ? "memproses..." : "lanjut ke pembayaran"}
      </button>
    </form>
  );
}
