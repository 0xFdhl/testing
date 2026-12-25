import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const appSettingMock = vi.hoisted(() => ({
  findUnique: vi.fn(),
}));

vi.mock("@/lib/prisma", () => ({
  prisma: { appSetting: appSettingMock },
}));

import { getEffectiveAppUrl } from "@/lib/settings";

beforeEach(() => {
  appSettingMock.findUnique.mockReset();
});

afterEach(() => {
  vi.unstubAllEnvs();
});

describe("getEffectiveAppUrl", () => {
  it("prefers the admin-saved app_url and strips trailing slashes", async () => {
    vi.stubEnv("NEXT_PUBLIC_APP_URL", "https://env.example.com");
    appSettingMock.findUnique.mockResolvedValue({
      value: "  https://shop.example.com///  ",
    });

    await expect(getEffectiveAppUrl()).resolves.toBe(
      "https://shop.example.com",
    );
  });

  it("falls back to NEXT_PUBLIC_APP_URL when the setting is missing or blank", async () => {
    vi.stubEnv("NEXT_PUBLIC_APP_URL", "https://env.example.com/");
    appSettingMock.findUnique.mockResolvedValue({ value: "   " });

    await expect(getEffectiveAppUrl()).resolves.toBe(
      "https://env.example.com",
    );
  });

  it("rejects non-http(s) URLs", async () => {
    appSettingMock.findUnique.mockResolvedValue({
      value: "javascript:alert(1)",
    });

    await expect(getEffectiveAppUrl()).rejects.toThrow("http or https");
  });

  it("rejects malformed URLs", async () => {
    appSettingMock.findUnique.mockResolvedValue({ value: "not a url" });

    await expect(getEffectiveAppUrl()).rejects.toThrow("invalid");
  });

  it("throws in production when no URL is configured", async () => {
    vi.stubEnv("NODE_ENV", "production");
    vi.stubEnv("NEXT_PUBLIC_APP_URL", "");
    appSettingMock.findUnique.mockResolvedValue(null);

    await expect(getEffectiveAppUrl()).rejects.toThrow("not configured");
  });

  it("defaults to localhost outside production", async () => {
    vi.stubEnv("NEXT_PUBLIC_APP_URL", "");
    appSettingMock.findUnique.mockResolvedValue(null);

    await expect(getEffectiveAppUrl()).resolves.toBe(
      "http://localhost:3000",
    );
  });
});
