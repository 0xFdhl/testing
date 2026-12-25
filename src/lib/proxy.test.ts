import { describe, it, expect } from "vitest";
import { NextRequest } from "next/server";
import { proxy, config } from "@/proxy";

function runProxy(path = "/") {
  return proxy(new NextRequest(new URL(path, "https://shop.example.com")));
}

describe("proxy middleware security headers", () => {
  function headersFor(): Headers {
    return runProxy().headers;
  }

  it("sets Content-Security-Policy with nonce and strict directives", () => {
    const csp = headersFor().get("Content-Security-Policy");
    expect(csp).toBeTruthy();
    expect(csp).toContain("default-src 'self'");
    expect(csp).toMatch(/script-src 'self' 'nonce-[A-Za-z0-9+/=]+' 'strict-dynamic'/);
    expect(csp).not.toContain("'unsafe-inline' 'unsafe-eval'");
    expect(csp).not.toContain("script-src 'self' 'unsafe-inline'");
    expect(csp).toContain("worker-src 'self'");
    expect(csp).toContain("manifest-src 'self'");
    expect(csp).toContain("object-src 'none'");
    expect(csp).toContain("frame-ancestors 'none'");
    expect(csp).toContain("form-action 'self'");
  });

  it("forwards a per-request nonce header to the renderer", () => {
    const first = runProxy();
    const second = runProxy();
    const csp1 = first.headers.get("Content-Security-Policy") ?? "";
    const csp2 = second.headers.get("Content-Security-Policy") ?? "";
    expect(csp1).not.toBe(csp2);
  });

  it("sets X-Content-Type-Options to nosniff", () => {
    expect(headersFor().get("X-Content-Type-Options")).toBe("nosniff");
  });

  it("sets X-Frame-Options to DENY", () => {
    expect(headersFor().get("X-Frame-Options")).toBe("DENY");
  });

  it("sets Strict-Transport-Security with long max-age + preload", () => {
    const hsts = headersFor().get("Strict-Transport-Security");
    expect(hsts).toContain("max-age=63072000");
    expect(hsts).toContain("includeSubDomains");
    expect(hsts).toContain("preload");
  });

  it("sets Referrer-Policy", () => {
    expect(headersFor().get("Referrer-Policy")).toBe(
      "strict-origin-when-cross-origin",
    );
  });

  it("sets Permissions-Policy restricting camera/mic/geolocation", () => {
    const pp = headersFor().get("Permissions-Policy");
    expect(pp).toContain("camera=()");
    expect(pp).toContain("microphone=()");
    expect(pp).toContain("geolocation=()");
  });

  it("config matcher excludes static assets", () => {
    const matcher = config.matcher.join("|");
    expect(matcher).toContain("_next/static");
    expect(matcher).toContain("favicon.ico");
  });
});
