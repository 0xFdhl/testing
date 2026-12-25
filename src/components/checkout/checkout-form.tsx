"use client";

import Image from "next/image";
import { useActionState, useEffect, useState } from "react";
import {
  createCheckoutOrder,
  type CheckoutActionState,
} from "@/actions/checkout";
import {
  calculateOrderTotals,
  formatPricingMinor,
  formatPricingShipping,
  roundIdrToUsdCents,
} from "@/lib/pricing";
import type { DisplaySize, Product } from "@/lib/products";
import {
  getShippingCostForCountry,
  type ShippingCosts,
} from "@/lib/shipping-cost";
import { cn } from "@/lib/utils";
import { CheckoutDetailsFields } from "./checkout-details-fields";
import { CheckoutGatewayInfo } from "./gateway-info";

const initialState: CheckoutActionState = { ok: false };

type CheckoutFormProps = {
  product: Product;
  initialSize: DisplaySize;
  initialQuantity?: number;
  showPaymentFailed?: boolean;
  shippingCosts: ShippingCosts;
  usdRate: number;
};

export function CheckoutForm({
  product,
  initialSize,
  initialQuantity = 1,
  showPaymentFailed = false,
  shippingCosts,
  usdRate,
}: CheckoutFormProps) {
  const [state, formAction, isPending] = useActionState(
    createCheckoutOrder,
    initialState,
  );
  const [country, setCountry] = useState("ID");
  const [quantity, setQuantity] = useState(initialQuantity);

  const shippingCost = getShippingCostForCountry(shippingCosts, country);
  const totals = calculateOrderTotals(
    [{ unitPrice: product.price, quantity }],
    shippingCost,
    country,
    usdRate,
  );

  useEffect(() => {
    if (state.ok && state.redirectUrl) {
      window.location.href = state.redirectUrl;
    }
  }, [state]);

  return (
    <form action={formAction} className="space-y-8">
      <input type="hidden" name="productSlug" value={product.slug} />
      <input type="hidden" name="size" value={initialSize} />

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

      <div className="flex gap-5 border-b border-black/10 pb-8">
        <div className="relative h-28 w-24 shrink-0 bg-neutral-100">
          {product.image.startsWith("https://") && (
            <Image
              src={product.image}
              alt={product.name}
              fill
              className="object-contain"
              sizes="96px"
            />
          )}
        </div>
        <div className="min-w-0 flex-1">
          <p className="text-[11px] font-semibold tracking-[0.2em] text-black/45 uppercase">
            Order summary
          </p>
          <h2 className="mt-1 text-lg font-bold tracking-tight text-black uppercase">
            {product.name}
          </h2>
          <p className="mt-1 text-sm text-black/55">
            Size {initialSize}
            {product.badge ? ` · ${product.badge}` : ""}
          </p>
          <p className="mt-2 text-xl font-bold text-black">
            {formatPricingMinor(
              totals.currency,
              totals.currency === "USD"
                ? roundIdrToUsdCents(product.price, usdRate)
                : product.price,
            )}
          </p>
        </div>
      </div>

      <div>
        <label
          htmlFor="quantity"
          className="mb-2 block text-sm font-medium text-black"
        >
          Jumlah
        </label>
        <select
          id="quantity"
          name="quantity"
          value={String(quantity)}
          onChange={(event) => setQuantity(Number(event.target.value))}
          disabled={isPending}
          className="w-full max-w-[8rem] rounded-md border border-black/20 bg-white px-3 py-2.5 text-sm text-black outline-none focus:border-black focus-visible:ring-2 focus-visible:ring-black focus-visible:ring-offset-2 focus-visible:ring-offset-white"
        >
          {Array.from({ length: 10 }, (_, i) => i + 1).map((n) => (
            <option key={n} value={n}>
              {n}
            </option>
          ))}
        </select>
      </div>

      <div className="space-y-2 rounded-lg border border-black/10 p-4 text-sm">
        <div className="flex justify-between gap-4">
          <span className="text-black/55">Subtotal ({quantity} item)</span>
          <span className="font-medium text-black">
            {formatPricingMinor(totals.currency, totals.subtotalPaymentMinor)}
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
            Harga katalog dalam IDR. Total USD adalah estimasi kurs saat ini dan
            ditagih lewat Stripe.
          </p>
        )}
        {shippingCost === null && (
          <p className="text-xs text-red-600">
            Ongkir untuk tujuan ini belum diatur. Hubungi admin sebelum checkout.
          </p>
        )}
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
