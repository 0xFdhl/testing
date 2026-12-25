"use client";

import { isPublicStripeTestMode } from "@/lib/stripe/public";
import { PaymentMethodsNote } from "./payment-methods-note";
import { XenditTestBanner } from "./xendit-test-banner";

export function CheckoutGatewayInfo({
  isInternational,
}: {
  isInternational: boolean;
}) {
  if (!isInternational) {
    return (
      <>
        <XenditTestBanner />
        <PaymentMethodsNote />
      </>
    );
  }

  return (
    <div className="space-y-3">
      {isPublicStripeTestMode() && (
        <div
          role="status"
          className="rounded-md border border-violet-500/35 bg-violet-50 px-4 py-3 text-sm text-violet-950"
        >
          <p className="font-semibold">Stripe Test Mode (Sandbox)</p>
          <p className="mt-1 leading-relaxed opacity-85">
            Pembayaran internasional diproses Stripe dalam USD - no real money.
          </p>
        </div>
      )}
      <div className="rounded-md border border-black/10 bg-black/[0.02] px-4 py-3 text-sm text-black/65">
        <p className="font-medium text-black/80">Pembayaran internasional</p>
        <p className="mt-2 leading-relaxed">
          Kamu akan diarahkan ke Stripe Checkout. Total ditagih dalam USD.
        </p>
      </div>
    </div>
  );
}
