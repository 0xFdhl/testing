import type { DisplaySize } from "@/lib/products/types";

export type OrderStatus = "PENDING" | "PAID" | "EXPIRED" | "CANCELLED";

export type FulfillmentStatus =
  | "UNFULFILLED"
  | "PROCESSING"
  | "SHIPPED"
  | "DELIVERED";

export type ShippingAddress = {
  recipientName: string;
  phone: string;
  street: string;
  street2?: string;
  city: string;
  state?: string;
  postalCode?: string;
  /** ISO 3166-1 alpha-2 country code, e.g. "ID", "SG", "US". */
  country: string;
  notes?: string;
};

export type OrderLineItem = {
  productSlug: string;
  productName: string;
  size: DisplaySize;
  quantity: number;
  unitPrice: number;
  /** Harga per unit dalam mata uang payment gateway (IDR atau USD cents). */
  unitPriceMinor?: number;
};

export type Provider = "xendit" | "stripe";
export type OrderCurrency = "IDR" | "USD";

export type Order = {
  externalId: string;
  userId?: string;
  xenditInvoiceId?: string;
  gatewayInvoiceId?: string;
  invoiceUrl?: string;
  provider: Provider;
  currency: OrderCurrency;
  status: OrderStatus;
  lineItems: OrderLineItem[];
  amount: number;
  paymentAmount?: number;
  shippingCost: number;
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  fulfillmentStatus: FulfillmentStatus;
  shippingAddress?: ShippingAddress;
  shippingCourier?: string;
  trackingNumber?: string;
  shippedAt?: Date;
  deliveredAt?: Date;
  createdAt: Date;
  paidAt?: Date;
  expiredAt?: Date;
  cancelledAt?: Date;
};

export type UpdateOrderInput = {
  status?: OrderStatus;
  xenditInvoiceId?: string;
  gatewayInvoiceId?: string;
  invoiceUrl?: string;
  provider?: Provider;
  currency?: OrderCurrency;
  paidAt?: Date;
  expiredAt?: Date;
  cancelledAt?: Date;
};

export type UpdateShipmentInput = {
  fulfillmentStatus: FulfillmentStatus;
  shippingCourier?: string;
  trackingNumber?: string;
};
