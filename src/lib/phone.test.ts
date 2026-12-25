import { describe, it, expect } from "vitest";
import { normalizePhoneNumber } from "@/lib/phone";

describe("normalizePhoneNumber", () => {
  it("normalizes Indonesian local numbers to E.164", () => {
    expect(normalizePhoneNumber("081234567890")).toBe("+6281234567890");
    expect(normalizePhoneNumber("0812-3456-7890")).toBe("+6281234567890");
  });

  it("normalizes Indonesian numbers without plus", () => {
    expect(normalizePhoneNumber("6281234567890")).toBe("+6281234567890");
  });

  it("keeps valid E.164 numbers", () => {
    expect(normalizePhoneNumber("+6281234567890")).toBe("+6281234567890");
    expect(normalizePhoneNumber("+6591234567")).toBe("+6591234567");
    expect(normalizePhoneNumber("+14155552671")).toBe("+14155552671");
  });

  it("strips common formatting characters", () => {
    expect(normalizePhoneNumber("+65 9123 4567")).toBe("+6591234567");
    expect(normalizePhoneNumber("+1 (415) 555-2671")).toBe("+14155552671");
  });

  it("rejects invalid input", () => {
    expect(normalizePhoneNumber("")).toBeNull();
    expect(normalizePhoneNumber("123456789")).toBeNull();
    expect(normalizePhoneNumber("08123")).toBeNull();
    expect(normalizePhoneNumber("+0123456789")).toBeNull();
  });
});
