import { describe, it, expect } from "vitest";
import { resolveGatewayForCountry } from "./router";

describe("resolveGatewayForCountry", () => {
  it("returns xendit for Indonesia", () => {
    expect(resolveGatewayForCountry("ID")).toBe("xendit");
    expect(resolveGatewayForCountry("id")).toBe("xendit");
  });

  it("returns stripe for every other country", () => {
    expect(resolveGatewayForCountry("SG")).toBe("stripe");
    expect(resolveGatewayForCountry("US")).toBe("stripe");
    expect(resolveGatewayForCountry("GB")).toBe("stripe");
  });
});
