import { describe, it, expect } from "vitest";
import {
  COURIER_OPTIONS,
  FULFILLMENT_LABELS,
  canTransitionFulfillment,
  getTrackingUrl,
} from "@/lib/shipping";

describe("getTrackingUrl", () => {
  it("returns a cekresi link for Indonesian couriers", () => {
    const url = getTrackingUrl("JNE", "JNE 123/456");
    expect(url).toBe("https://cekresi.com/?noresi=JNE%20123%2F456");
  });

  it("uses courier-specific tracking links for international couriers", () => {
    expect(getTrackingUrl("DHL", "1234567890")).toBe(
      "https://www.dhl.com/en/express/tracking.html?AWB=1234567890",
    );
    expect(getTrackingUrl("FedEx", "1234567890")).toBe(
      "https://www.fedex.com/fedextrack/?trknbr=1234567890",
    );
    expect(getTrackingUrl("UPS", "1Z999AA10123456784")).toBe(
      "https://www.ups.com/track?tracknum=1Z999AA10123456784",
    );
    expect(getTrackingUrl("USPS", "9400111899223856928499")).toBe(
      "https://tools.usps.com/go/TrackConfirmAction?tLabels=9400111899223856928499",
    );
  });

  it("returns null when courier or tracking number is missing", () => {
    expect(getTrackingUrl("JNE", undefined)).toBeNull();
    expect(getTrackingUrl("", "JNE123")).toBeNull();
    expect(getTrackingUrl(undefined, undefined)).toBeNull();
  });
});

describe("COURIER_OPTIONS", () => {
  it("includes both domestic and international couriers", () => {
    expect(COURIER_OPTIONS).toEqual(
      expect.arrayContaining(["JNE", "J&T", "DHL", "FedEx", "UPS", "USPS"]),
    );
  });
});

describe("canTransitionFulfillment", () => {
  it("allows forward and same-stage transitions", () => {
    expect(canTransitionFulfillment("UNFULFILLED", "PROCESSING")).toBe(true);
    expect(canTransitionFulfillment("UNFULFILLED", "SHIPPED")).toBe(true);
    expect(canTransitionFulfillment("PROCESSING", "SHIPPED")).toBe(true);
    expect(canTransitionFulfillment("SHIPPED", "DELIVERED")).toBe(true);
    expect(canTransitionFulfillment("SHIPPED", "SHIPPED")).toBe(true);
  });

  it("rejects backward transitions", () => {
    expect(canTransitionFulfillment("PROCESSING", "UNFULFILLED")).toBe(false);
    expect(canTransitionFulfillment("SHIPPED", "PROCESSING")).toBe(false);
    expect(canTransitionFulfillment("DELIVERED", "SHIPPED")).toBe(false);
    expect(canTransitionFulfillment("DELIVERED", "UNFULFILLED")).toBe(false);
  });
});

describe("FULFILLMENT_LABELS", () => {
  it("has labels for every fulfillment status", () => {
    expect(Object.keys(FULFILLMENT_LABELS)).toEqual([
      "UNFULFILLED",
      "PROCESSING",
      "SHIPPED",
      "DELIVERED",
    ]);
  });
});
