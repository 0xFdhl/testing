import "server-only";
import { createHash, randomUUID } from "node:crypto";
import { prisma } from "@/lib/prisma";
import type { OrderLineItem, ShippingAddress } from "@/lib/orders";
import { emitOrderNotification } from "@/lib/notifications/emit";
import { logger } from "@/lib/logger";
import {
  SHIPPING_COST_ID_KEY,
  SHIPPING_COST_INTL_KEY,
  getShippingCostForCountry,
  getShippingZoneLabel,
  shippingCostsFromRows,
} from "@/lib/shipping-cost";
import { isStripeTestMode } from "@/lib/stripe";
import { isXenditTestMode } from "@/lib/xendit";
import { getEffectiveAppUrl } from "@/lib/settings";
import { createCheckout, calculateAmountMinor, resolveCurrency } from "./index";
import { resolveGatewayForCountry } from "./router";

type Customer = {
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  shippingAddress: ShippingAddress;
};
type Item = { productSlug: string; size: OrderLineItem["size"]; quantity: number };
export type CheckoutResult = { ok: boolean; redirectUrl?: string; error?: string; fieldErrors?: Record<string, string[]> };

class CheckoutConfigError extends Error {}

function pendingResult(order: { invoiceUrl: string | null }): CheckoutResult {
  return order.invoiceUrl ? { ok: true, redirectUrl: order.invoiceUrl } : {
    ok: false, error: "Checkout sedang diproses atau perlu rekonsiliasi. Periksa pesanan sebelum mencoba pembayaran lain.",
  };
}

export async function checkoutForUser(userId: string, items: Item[], input: Customer, cancelPath: string): Promise<CheckoutResult> {
  const customer: Customer = {
    customerName: input.customerName,
    customerEmail: input.customerEmail,
    customerPhone: input.customerPhone,
    shippingAddress: input.shippingAddress,
  };
  const user = await prisma.user.findUnique({ where: { id: userId }, select: { id: true } });
  if (!user) return { ok: false, error: "Silakan login kembali." };
  const provider = resolveGatewayForCountry(customer.shippingAddress.country);
  const currency = resolveCurrency(provider);
  let paymentLive: boolean;
  try {
    paymentLive = provider === "stripe" ? !isStripeTestMode() : !isXenditTestMode();
  } catch (error) {
    logger.error("checkout gateway not configured", {
      provider,
      err: String(error),
    });
    return {
      ok: false,
      error:
        provider === "stripe"
          ? "Pembayaran internasional belum tersedia: konfigurasi Stripe belum diatur. Hubungi admin."
          : "Pembayaran belum tersedia: konfigurasi Xendit belum diatur. Hubungi admin.",
    };
  }
  const settingRows = await prisma.appSetting.findMany({
    where: { key: { in: [SHIPPING_COST_ID_KEY, SHIPPING_COST_INTL_KEY] } },
    select: { key: true, value: true },
  });
  const shippingCost = getShippingCostForCountry(
    shippingCostsFromRows(settingRows),
    customer.shippingAddress.country,
  );
  // Resolve before reserving stock so a misconfigured URL cannot strand an order.
  let appUrl: string;
  try {
    appUrl = await getEffectiveAppUrl();
  } catch (error) {
    logger.error("checkout app url not configured", { err: String(error) });
    return {
      ok: false,
      error: "URL aplikasi belum diatur dengan benar. Hubungi admin.",
    };
  }
  const grouped = new Map<string, Item>();
  for (const item of items) {
    const key = JSON.stringify([item.productSlug, item.size]);
    const previous = grouped.get(key);
    grouped.set(key, { ...item, quantity: item.quantity + (previous?.quantity ?? 0) });
  }
  const canonicalItems = [...grouped.values()].sort((a, b) => JSON.stringify(a).localeCompare(JSON.stringify(b)));
  const checkoutKey = createHash("sha256").update(JSON.stringify([userId, provider, paymentLive, canonicalItems, customer])).digest("hex");
  const externalId = `ORD-${randomUUID()}`;
  let reserved = false;
  try {
    const order = await prisma.$transaction(async (tx) => {
      const existing = await tx.order.findUnique({ where: { checkoutKey } });
      if (existing) return existing;
      if (shippingCost === null) {
        throw new CheckoutConfigError("Ongkir belum diatur. Hubungi admin sebelum melanjutkan checkout.");
      }
      if (await tx.order.count({ where: { userId, createdAt: { gte: new Date(Date.now() - 60_000) } } }) >= 5) {
        throw new Error("Checkout rate limit");
      }
      const products = await tx.product.findMany({
        where: { slug: { in: [...new Set(canonicalItems.map((item) => item.productSlug))] } },
      });
      const productsBySlug = new Map(products.map((product) => [product.slug, product]));
      const lineItems: OrderLineItem[] = [];
      for (const item of canonicalItems) {
        const product = productsBySlug.get(item.productSlug);
        if (!product || !Array.isArray(product.sizes) || !product.sizes.includes(item.size)) throw new Error("Product or size unavailable");
        const stock = { ...(product.stock as Record<string, number>) };
        if (!Number.isSafeInteger(stock[item.size]) || stock[item.size] < item.quantity) throw new Error("Insufficient stock");
        stock[item.size] -= item.quantity;
        const changed = await tx.product.updateMany({ where: { id: product.id, updatedAt: product.updatedAt }, data: { stock } });
        if (changed.count !== 1) throw new Error("Stock changed; retry checkout");
        const unitPriceMinor = calculateAmountMinor(provider, product.price);
        if (!Number.isSafeInteger(unitPriceMinor) || unitPriceMinor <= 0) throw new Error("Invalid unit price");
        lineItems.push({
          ...item,
          productName: product.name,
          unitPrice: product.price,
          unitPriceMinor,
        });
      }
      // Round each unit exactly once, then sum the same units the gateway receives.
      const subtotal = lineItems.reduce((sum, item) => sum + item.unitPrice * item.quantity, 0);
      const amount = subtotal + shippingCost;
      const itemsPaymentMinor = lineItems.reduce(
        (sum, item) => sum + (item.unitPriceMinor ?? 0) * item.quantity,
        0,
      );
      const shippingPaymentMinor =
        shippingCost > 0 ? calculateAmountMinor(provider, shippingCost) : 0;
      if (shippingCost > 0 && shippingPaymentMinor <= 0) {
        throw new Error("Invalid shipping amount");
      }
      const paymentAmount = itemsPaymentMinor + shippingPaymentMinor;
      if ([amount, paymentAmount].some((n) => !Number.isSafeInteger(n) || n <= 0 || n > 2147483647)) throw new Error("Invalid payment amount");
      return tx.order.create({
        data: {
          externalId,
          userId,
          checkoutKey,
          lineItems: lineItems as object,
          amount,
          shippingCost,
          paymentAmount,
          paymentLive,
          provider,
          currency,
          customerName: customer.customerName,
          customerEmail: customer.customerEmail,
          customerPhone: customer.customerPhone,
          shippingAddress: customer.shippingAddress as object,
          status: "PENDING",
        },
      });
    }, { isolationLevel: "Serializable" });
    if (order.externalId !== externalId) return pendingResult(order);
    reserved = true;
    const storedItems = order.lineItems as OrderLineItem[];
    const gatewayItems = storedItems.map((item) => ({
      name: `${item.productName} — ${item.size}`,
      quantity: item.quantity,
      unitPriceMinor:
        item.unitPriceMinor ?? calculateAmountMinor(provider, item.unitPrice),
    }));
    const itemsMinorTotal = gatewayItems.reduce(
      (sum, item) => sum + item.unitPriceMinor * item.quantity,
      0,
    );
    const shippingMinor = order.paymentAmount! - itemsMinorTotal;
    if (!Number.isSafeInteger(shippingMinor) || shippingMinor < 0) {
      throw new Error("Invalid shipping amount");
    }
    if (shippingMinor > 0) {
      gatewayItems.push({
        name: `Ongkir — ${getShippingZoneLabel(customer.shippingAddress.country)}`,
        quantity: 1,
        unitPriceMinor: shippingMinor,
      });
    }
    const session = await createCheckout(provider, {
      externalId,
      amountMinor: order.paymentAmount!,
      currency,
      customerName: customer.customerName,
      customerEmail: customer.customerEmail,
      customerPhone: customer.customerPhone,
      description: `Order ${externalId}`,
      items: gatewayItems,
      successUrl: `${appUrl}/checkout/success?order=${encodeURIComponent(externalId)}`,
      cancelUrl: `${appUrl}${cancelPath}&order=${encodeURIComponent(externalId)}`,
    });
    if (!session.sessionId || !session.url) throw new Error("Invalid checkout response");
    // Do not swallow DB attachment failures: the invoice may already be payable.
    // Retry transient DB failures before giving up on persisting the gateway link.
    let attachError: unknown = null;
    for (let attempt = 0; attempt < 3; attempt += 1) {
      try {
        await prisma.order.update({
          where: { externalId },
          data: { gatewayInvoiceId: session.sessionId, invoiceUrl: session.url },
        });
        attachError = null;
        break;
      } catch (error) {
        attachError = error;
        if (attempt < 2) {
          await new Promise((resolve) => setTimeout(resolve, 200 * (attempt + 1)));
        }
      }
    }
    if (attachError) throw attachError;
    await emitOrderNotification(
      {
        externalId,
        userId,
        customerName: customer.customerName,
        amount: order.amount,
        currency: order.currency as "IDR" | "USD",
        paymentAmount: order.paymentAmount,
        status: "PENDING",
      },
      "order_created",
    );
    return { ok: true, redirectUrl: session.url };
  } catch (error) {
    logger.error("checkout failed", { externalId, provider, reserved, err: String(error) });
    const existing = await prisma.order.findUnique({ where: { checkoutKey } });
    if (existing) return pendingResult(existing);
    if (error instanceof CheckoutConfigError) return { ok: false, error: error.message };
    // Never release stock/cancel after a network timeout: the gateway may have
    // accepted the request. A pending reservation must be reconciled first.
    return { ok: false, error: "Checkout belum berhasil. Periksa stok dan pesanan, lalu coba kembali." };
  }
}
