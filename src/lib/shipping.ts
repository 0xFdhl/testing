export type FulfillmentStatus =
  | "UNFULFILLED"
  | "PROCESSING"
  | "SHIPPED"
  | "DELIVERED";

export const FULFILLMENT_LABELS: Record<FulfillmentStatus, string> = {
  UNFULFILLED: "Belum diproses",
  PROCESSING: "Sedang diproses",
  SHIPPED: "Dalam pengiriman",
  DELIVERED: "Diterima",
};

export const FULFILLMENT_BADGE_STYLES: Record<FulfillmentStatus, string> = {
  UNFULFILLED: "bg-zinc-100 text-zinc-600",
  PROCESSING: "bg-amber-100 text-amber-700",
  SHIPPED: "bg-blue-100 text-blue-700",
  DELIVERED: "bg-emerald-100 text-emerald-700",
};

const FULFILLMENT_RANK: Record<FulfillmentStatus, number> = {
  UNFULFILLED: 0,
  PROCESSING: 1,
  SHIPPED: 2,
  DELIVERED: 3,
};

/**
 * Pengiriman hanya boleh maju (boleh lompat tahap) atau tetap di tahap yang
 * sama untuk koreksi data kurir/resi. Status yang sudah lebih maju tidak bisa
 * dimundurkan.
 */
export function canTransitionFulfillment(
  from: FulfillmentStatus,
  to: FulfillmentStatus,
): boolean {
  return FULFILLMENT_RANK[to] >= FULFILLMENT_RANK[from];
}

export const COURIER_OPTIONS = [
  "JNE",
  "J&T",
  "SiCepat",
  "POS Indonesia",
  "AnterAja",
  "TIKI",
  "Ninja Xpress",
  "SPX",
  "DHL",
  "FedEx",
  "UPS",
  "USPS",
  "Lainnya",
] as const;

const COURIER_TRACKING_URLS: Array<{
  match: RegExp;
  build: (trackingNumber: string) => string;
}> = [
  {
    match: /\bdhl\b/i,
    build: (no) =>
      `https://www.dhl.com/en/express/tracking.html?AWB=${encodeURIComponent(no)}`,
  },
  {
    match: /\bfedex\b/i,
    build: (no) =>
      `https://www.fedex.com/fedextrack/?trknbr=${encodeURIComponent(no)}`,
  },
  {
    match: /\bups\b/i,
    build: (no) =>
      `https://www.ups.com/track?tracknum=${encodeURIComponent(no)}`,
  },
  {
    match: /\busps\b/i,
    build: (no) =>
      `https://tools.usps.com/go/TrackConfirmAction?tLabels=${encodeURIComponent(no)}`,
  },
];

/**
 * Link pelacakan paket. Kurir internasional memakai halaman resmi masing-masing;
 * kurir domestik/unknown memakai agregator cekresi.com karena halaman resmi
 * tiap kurir Indonesia tidak punya format query string yang konsisten.
 */
export function getTrackingUrl(
  courier: string | undefined,
  trackingNumber: string | undefined,
): string | null {
  const trimmedCourier = courier?.trim();
  const trimmedNumber = trackingNumber?.trim();
  if (!trimmedCourier || !trimmedNumber) return null;
  for (const entry of COURIER_TRACKING_URLS) {
    if (entry.match.test(trimmedCourier)) return entry.build(trimmedNumber);
  }
  return `https://cekresi.com/?noresi=${encodeURIComponent(trimmedNumber)}`;
}
