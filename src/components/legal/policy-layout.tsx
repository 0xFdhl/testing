import type { ReactNode } from "react";
import Link from "next/link";
import { Navbar } from "@/components/layout/navbar";

const policyLinks = [
  { label: "Kebijakan pengiriman", href: "/shipping-policy" },
  { label: "Kebijakan pengembalian", href: "/returns-policy" },
  { label: "Kebijakan privasi", href: "/privacy-policy" },
  { label: "Syarat & ketentuan", href: "/terms-of-service" },
];

export function PolicyLayout({
  title,
  effectiveDate,
  children,
}: {
  title: string;
  effectiveDate: string;
  children: ReactNode;
}) {
  return (
    <main id="main-content" className="min-h-screen bg-white">
      <Navbar variant="solid" layout="shop" />
      <div className="mx-auto max-w-3xl px-4 pt-[calc(var(--site-header-height)+1.5rem)] pb-16 sm:px-6 sm:pb-20 md:px-10 md:pt-[calc(var(--site-header-height-md)+2rem)]">
        <p className="text-[11px] font-semibold tracking-[0.25em] text-black/45 uppercase">
          Legal
        </p>
        <h1 className="mt-3 text-2xl font-bold tracking-tight text-black lowercase sm:text-3xl">
          {title}
        </h1>
        <p className="mt-2 text-xs text-black/45">
          Berlaku efektif {effectiveDate}
        </p>

        <div className="mt-8 space-y-8 text-sm leading-relaxed text-black/70">
          {children}
        </div>

        <nav
          aria-label="Kebijakan lainnya"
          className="mt-12 flex flex-wrap gap-x-5 gap-y-2 border-t border-black/10 pt-6 text-xs text-black/55"
        >
          {policyLinks.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              className="underline-offset-4 transition-colors hover:text-black hover:underline"
            >
              {link.label}
            </Link>
          ))}
        </nav>
      </div>
    </main>
  );
}

export function PolicySection({
  title,
  children,
}: {
  title: string;
  children: ReactNode;
}) {
  return (
    <section>
      <h2 className="text-base font-bold text-black">{title}</h2>
      <div className="mt-2 space-y-3">{children}</div>
    </section>
  );
}
