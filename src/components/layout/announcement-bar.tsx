import Link from "next/link";

const ANNOUNCEMENT = "bebetter · EXPLORE THE COLLECTION · NEW ARRIVALS · SHOP NOW";

export function AnnouncementBar() {
  return (
    <Link
      href="/shop"
      aria-label="Explore the collection and new arrivals"
      className="fixed inset-x-0 top-0 z-[60] flex h-[var(--announcement-total-height)] items-center overflow-hidden bg-black pt-[env(safe-area-inset-top)] text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-white"
    >
      <span className="sr-only">{ANNOUNCEMENT}</span>
      <span aria-hidden className="announcement-track flex w-max items-center">
        {Array.from({ length: 16 }, (_, index) => (
          <span
            key={index}
            className="flex shrink-0 items-center gap-3 px-4 text-[9px] font-medium tracking-[0.2em] sm:text-[10px] sm:tracking-[0.24em]"
          >
            <span>{ANNOUNCEMENT}</span>
            <span className="text-white/50">✦</span>
          </span>
        ))}
      </span>
    </Link>
  );
}
