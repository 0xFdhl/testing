import { describe, it, expect } from "vitest";
import {
  buildShipmentTimeline,
  getCurrentTimelineIndex,
  type ShipmentTimelineInput,
} from "@/lib/shipment-timeline";

const createdAt = new Date("2026-12-01T00:00:00Z");
const paidAt = new Date("2026-12-01T01:00:00Z");
const shippedAt = new Date("2026-12-02T00:00:00Z");
const deliveredAt = new Date("2026-12-04T00:00:00Z");

function build(overrides: Partial<ShipmentTimelineInput>) {
  return buildShipmentTimeline({
    status: "PAID",
    fulfillmentStatus: "UNFULFILLED",
    createdAt,
    paidAt,
    ...overrides,
  });
}

describe("shipment timeline", () => {
  it("marks only payment as current right after payment", () => {
    const steps = build({});
    expect(steps.map((step) => step.done)).toEqual([
      true,
      true,
      false,
      false,
      false,
    ]);
    expect(getCurrentTimelineIndex(steps)).toBe(1);
  });

  it("marks processing as current while being packed", () => {
    const steps = build({ fulfillmentStatus: "PROCESSING" });
    expect(getCurrentTimelineIndex(steps)).toBe(2);
  });

  it("marks shipped as current while in transit, not delivered", () => {
    const steps = build({ fulfillmentStatus: "SHIPPED", shippedAt });
    expect(steps.map((step) => step.done)).toEqual([
      true,
      true,
      true,
      true,
      false,
    ]);
    expect(getCurrentTimelineIndex(steps)).toBe(3);
  });

  it("marks delivered as current once received", () => {
    const steps = build({
      fulfillmentStatus: "DELIVERED",
      shippedAt,
      deliveredAt,
    });
    expect(steps.every((step) => step.done)).toBe(true);
    expect(getCurrentTimelineIndex(steps)).toBe(4);
  });

  it("does not mark fulfillment stages done before payment", () => {
    const steps = build({
      status: "PENDING",
      fulfillmentStatus: "SHIPPED",
      shippedAt,
    });
    expect(steps.map((step) => step.done)).toEqual([
      true,
      false,
      false,
      false,
      false,
    ]);
    expect(getCurrentTimelineIndex(steps)).toBe(0);
  });

  it("returns -1 when no steps are done", () => {
    expect(getCurrentTimelineIndex([])).toBe(-1);
  });
});
