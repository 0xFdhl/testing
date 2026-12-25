import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const maintenance = vi.hoisted(() => ({
  runMaintenance: vi.fn(),
}));
vi.mock("@/lib/maintenance", () => ({
  runMaintenance: maintenance.runMaintenance,
}));
vi.mock("@/lib/logger", () => ({
  logger: { info: vi.fn(), warn: vi.fn(), error: vi.fn() },
}));

import { GET } from "./route";

describe("cron maintenance route", () => {
  beforeEach(() => {
    maintenance.runMaintenance.mockReset();
    vi.stubEnv("CRON_SECRET", "test-cron-secret");
  });
  afterEach(() => vi.unstubAllEnvs());

  it("rejects requests without the cron secret", async () => {
    const res = await GET(new Request("https://example.com/api/cron/maintenance"));
    expect(res.status).toBe(401);
    expect(maintenance.runMaintenance).not.toHaveBeenCalled();
  });

  it("rejects when CRON_SECRET is not configured", async () => {
    vi.stubEnv("CRON_SECRET", "");
    const res = await GET(
      new Request("https://example.com/api/cron/maintenance", {
        headers: { authorization: "Bearer test-cron-secret" },
      }),
    );
    expect(res.status).toBe(401);
  });

  it("runs maintenance with a valid bearer secret", async () => {
    maintenance.runMaintenance.mockResolvedValue({
      reconciled: 2,
      expiredNoInvoice: 1,
      reconcileErrors: 0,
      purgedWebhooks: 3,
    });
    const res = await GET(
      new Request("https://example.com/api/cron/maintenance", {
        headers: { authorization: "Bearer test-cron-secret" },
      }),
    );
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({
      ok: true,
      reconciled: 2,
      expiredNoInvoice: 1,
      reconcileErrors: 0,
      purgedWebhooks: 3,
    });
  });
});
