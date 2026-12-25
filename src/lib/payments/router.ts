import type { Provider } from "./types";

export function resolveGatewayForCountry(country: string): Provider {
  return country.trim().toUpperCase() === "ID" ? "xendit" : "stripe";
}
