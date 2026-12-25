import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const queryRaw = vi.hoisted(() => vi.fn());
vi.mock("@/lib/prisma", () => ({
  prisma: { $queryRaw: queryRaw },
}));

import {
  consumeRateLimit,
  getClientIp,
  getClientIpFromHeaders,
  isSameOrigin,
} from "@/lib/rate-limit";

describe("consumeRateLimit", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-12-01T00:00:00Z"));
    queryRaw.mockReset();
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllEnvs();
  });

  it("allows a request while count is within the limit", async () => {
    queryRaw.mockResolvedValueOnce([
      { attempts: 1, resetAt: new Date(Date.now() + 1000) },
    ]);
    const result = await consumeRateLimit("test-first", 5, 1000);
    expect(result).toEqual({ allowed: true, retryAfterMs: 0 });
  });

  it("blocks when attempts exceed the limit and reports retry time", async () => {
    queryRaw.mockResolvedValueOnce([
      { attempts: 6, resetAt: new Date(Date.now() + 1500) },
    ]);
    const result = await consumeRateLimit("test-block", 5, 1000);
    expect(result.allowed).toBe(false);
    expect(result.retryAfterMs).toBe(1500);
  });

  it("never returns a negative retry window", async () => {
    queryRaw.mockResolvedValueOnce([
      { attempts: 6, resetAt: new Date(Date.now() - 500) },
    ]);
    const result = await consumeRateLimit("test-expired", 5, 1000);
    expect(result.allowed).toBe(false);
    expect(result.retryAfterMs).toBe(0);
  });

  it("fails closed when the upsert returns no row", async () => {
    queryRaw.mockResolvedValueOnce([]);
    const result = await consumeRateLimit("test-empty", 5, 1000);
    expect(result.allowed).toBe(false);
  });
});

describe("getClientIp", () => {
  it("prefers x-real-ip over x-forwarded-for", () => {
    const req = new Request("https://example.com", {
      headers: {
        "x-real-ip": "198.51.100.7",
        "x-forwarded-for": "203.0.113.5, 198.51.100.7",
      },
    });
    expect(getClientIp(req)).toBe("198.51.100.7");
  });

  it("uses the right-most x-forwarded-for entry", () => {
    const req = new Request("https://example.com", {
      headers: { "x-forwarded-for": "203.0.113.5, 198.51.100.1" },
    });
    expect(getClientIp(req)).toBe("198.51.100.1");
  });

  it("trims whitespace from headers", () => {
    expect(
      getClientIpFromHeaders(
        new Headers({ "x-forwarded-for": "  203.0.113.5  " }),
      ),
    ).toBe("203.0.113.5");
  });

  it("returns unknown when no header present", () => {
    const req = new Request("https://example.com");
    expect(getClientIp(req)).toBe("unknown");
  });
});

describe("isSameOrigin", () => {
  afterEach(() => vi.unstubAllEnvs());

  it("accepts matching Origin", () => {
    const req = new Request("https://shop.example.com/api/test", {
      method: "POST",
      headers: { origin: "https://shop.example.com" },
    });
    expect(isSameOrigin(req)).toBe(true);
  });

  it("accepts matching Referer when Origin is absent", () => {
    const req = new Request("https://shop.example.com/api/test", {
      method: "POST",
      headers: { referer: "https://shop.example.com/checkout" },
    });
    expect(isSameOrigin(req)).toBe(true);
  });

  it("rejects a foreign Origin", () => {
    const req = new Request("https://shop.example.com/api/test", {
      method: "POST",
      headers: { origin: "https://evil.example" },
    });
    expect(isSameOrigin(req)).toBe(false);
  });

  it("fails closed when both Origin and Referer are missing", () => {
    const req = new Request("https://shop.example.com/api/test", {
      method: "POST",
    });
    expect(isSameOrigin(req)).toBe(false);
  });

  it("allows the configured app host behind an internal proxy host", () => {
    vi.stubEnv("NEXT_PUBLIC_APP_URL", "https://shop.example.com/");
    const req = new Request("http://internal:3000/api/test", {
      method: "POST",
      headers: { origin: "https://shop.example.com" },
    });
    expect(isSameOrigin(req)).toBe(true);
  });
});
