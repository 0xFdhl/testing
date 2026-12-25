import { describe, it, expect } from "vitest";
import { COUNTRIES, getCountryName, isCountryCode } from "@/lib/countries";

describe("countries", () => {
  it("contains all ISO 3166-1 alpha-2 codes uniquely", () => {
    const codes = COUNTRIES.map((country) => country.code);
    expect(new Set(codes).size).toBe(codes.length);
    expect(codes).toHaveLength(249);
    expect(codes).toContain("ID");
    expect(codes).toContain("SG");
    expect(codes).toContain("US");
  });

  it("validates country codes", () => {
    expect(isCountryCode("ID")).toBe(true);
    expect(isCountryCode("id")).toBe(false);
    expect(isCountryCode("XX")).toBe(false);
  });

  it("returns country display name with fallback for legacy values", () => {
    expect(getCountryName("ID")).toBe("Indonesia");
    expect(getCountryName("SG")).toBe("Singapore");
    expect(getCountryName("Indonesia")).toBe("Indonesia");
  });
});
