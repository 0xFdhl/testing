import { notFound } from "next/navigation";
import { OrderDetailClient } from "@/components/admin/order-detail-client";
import { prisma } from "@/lib/prisma";
import type { ShippingAddress } from "@/lib/orders";

type PageProps = {
  params: Promise<{ externalId: string }>;
};

type LineItem = {
  productSlug: string;
  productName: string;
  size: string;
  quantity: number;
  unitPrice: number;
  unitPriceMinor?: number;
};

export default async function OrderDetailPage({ params }: PageProps) {
  const { externalId } = await params;

  const order = await prisma.order.findUnique({
    where: { externalId },
  });
  if (!order) notFound();

  const lineItems = (order.lineItems as LineItem[]) ?? [];
  const slugs = lineItems.map((item) => item.productSlug);
  const products = await prisma.product.findMany({
    where: { slug: { in: slugs } },
    select: { slug: true, images: true },
  });
  const imageBySlug = Object.fromEntries(
    products.map((p) => [p.slug, p.images[0]]),
  );

  const enrichedLineItems = lineItems.map((item) => ({
    ...item,
    image: imageBySlug[item.productSlug],
  }));

  return (
    <OrderDetailClient
      order={{
        externalId: order.externalId,
        status: order.status,
        amount: order.amount,
        currency: order.currency,
        paymentAmount: order.paymentAmount,
        shippingCost: order.shippingCost,
        customerName: order.customerName,
        customerEmail: order.customerEmail,
        customerPhone: order.customerPhone,
        invoiceUrl: order.invoiceUrl,
        xenditInvoiceId: order.xenditInvoiceId,
        createdAt: order.createdAt.toISOString(),
        paidAt: order.paidAt?.toISOString() ?? null,
        expiredAt: order.expiredAt?.toISOString() ?? null,
        cancelledAt: order.cancelledAt?.toISOString() ?? null,
        fulfillmentStatus: order.fulfillmentStatus,
        shippingAddress: (order.shippingAddress as ShippingAddress | null) ?? null,
        shippingCourier: order.shippingCourier,
        trackingNumber: order.trackingNumber,
        shippedAt: order.shippedAt?.toISOString() ?? null,
        deliveredAt: order.deliveredAt?.toISOString() ?? null,
        lineItems: enrichedLineItems,
      }}
    />
  );
}
