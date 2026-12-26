import { redirect } from "next/navigation";
import Link from "next/link";
import { auth } from "@/lib/next-auth";
import {
  getLatestOrderByUserId,
  getOrdersByUserId,
  getPaidOrderTotalsByUserId,
} from "@/lib/orders";
import { Navbar } from "@/components/layout/navbar";
import { ShipmentBadge } from "@/components/account/shipment-section";
import { formatIdr, formatDate } from "@/lib/format-admin";
import { formatUsdFromCents } from "@/lib/format";
import { formatOrderAmount } from "@/lib/format-order";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "My Account",
};

const statusStyles: Record<string, string> = {
  PENDING: "bg-amber-100 text-amber-700",
  PAID: "bg-green-100 text-green-700",
  EXPIRED: "bg-red-100 text-red-700",
  CANCELLED: "bg-zinc-100 text-zinc-500",
};

const statusLabels: Record<string, string> = {
  PENDING: "Pending",
  PAID: "Paid",
  EXPIRED: "Expired",
  CANCELLED: "Cancelled",
};

const ORDERS_PER_PAGE = 10;

type AccountPageProps = {
  searchParams: Promise<{ page?: string }>;
};

export default async function AccountPage({ searchParams }: AccountPageProps) {
  const session = await auth();

  if (!session?.user?.id) {
    redirect("/login");
  }

  const params = await searchParams;
  const requestedPage = Number(params.page);
  let page =
    Number.isInteger(requestedPage) && requestedPage > 0 ? requestedPage : 1;

  let result = await getOrdersByUserId(
    session.user.id,
    ORDERS_PER_PAGE,
    (page - 1) * ORDERS_PER_PAGE,
  );
  const totalOrders = result.total;
  const totalPages = Math.max(1, Math.ceil(totalOrders / ORDERS_PER_PAGE));
  if (page > totalPages) {
    page = totalPages;
    result = await getOrdersByUserId(
      session.user.id,
      ORDERS_PER_PAGE,
      (page - 1) * ORDERS_PER_PAGE,
    );
  }
  const { orders } = result;
  const [totalSpent, lastOrder] = await Promise.all([
    getPaidOrderTotalsByUserId(session.user.id),
    getLatestOrderByUserId(session.user.id),
  ]);
  const totalSpentParts: string[] = [];
  if (totalSpent.idr > 0 || totalSpent.usdCents === 0) {
    totalSpentParts.push(formatIdr(totalSpent.idr));
  }
  if (totalSpent.usdCents > 0) {
    totalSpentParts.push(formatUsdFromCents(totalSpent.usdCents));
  }

  return (
    <main id="main-content" className="min-h-screen bg-white">
      <Navbar variant="white" layout="shop" />

      <div className="mx-auto max-w-3xl px-4 pt-[calc(var(--site-header-height)+1.5rem)] pb-16 sm:px-6 sm:pb-20 md:px-10 md:pt-[calc(var(--site-header-height-md)+2rem)]">
        <div className="flex items-center gap-3 sm:gap-5">
          {session.user.image ? (
            <img
              src={session.user.image}
              alt={session.user.name ?? "User"}
            className="h-14 w-14 rounded-full object-cover ring-2 ring-zinc-200 sm:h-16 sm:w-16"
            />
          ) : (
            <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full bg-zinc-200 text-xl font-bold text-zinc-500 sm:h-16 sm:w-16">
              {session.user.name?.charAt(0)?.toUpperCase() ?? "?"}
            </span>
          )}
          <div>
            <h1 className="text-xl font-bold text-black">
              {session.user.name ?? "Customer"}
            </h1>
            <p className="mt-0.5 text-sm text-zinc-500">
              {session.user.email}
            </p>
          </div>
        </div>

        <div className="mt-8 grid grid-cols-2 gap-3 sm:mt-10 sm:grid-cols-3 sm:gap-4">
          <div className="rounded-lg border border-zinc-200 p-3 sm:p-4">
            <p className="text-xl font-bold text-black sm:text-2xl">{totalOrders}</p>
            <p className="mt-1 text-xs text-zinc-500 uppercase tracking-wider">Orders</p>
          </div>
          <div className="rounded-lg border border-zinc-200 p-3 sm:p-4">
            {totalSpentParts.map((part) => (
              <p
                key={part}
                className="break-words text-lg font-bold text-black sm:text-xl"
              >
                {part}
              </p>
            ))}
            <p className="mt-1 text-xs text-zinc-500 uppercase tracking-wider">Total Spent</p>
          </div>
          <div className="col-span-2 rounded-lg border border-zinc-200 p-3 sm:col-span-1 sm:p-4">
            <p className="text-sm font-bold text-black sm:text-base">
              {lastOrder ? formatDate(lastOrder.createdAt) : "—"}
            </p>
            <p className="mt-1 text-xs text-zinc-500 uppercase tracking-wider">Last Order</p>
          </div>
        </div>

        <div className="mt-10 sm:mt-12">
          <h2 className="text-lg font-bold text-black">Order History</h2>

          {orders.length === 0 ? (
            <div className="mt-6 rounded-lg border border-zinc-200 p-8 text-center">
              <p className="text-sm text-zinc-500">
                No orders yet. Start shopping to see your order history here.
              </p>
              <Link
                href="/shop"
                className="mt-4 inline-flex h-10 items-center rounded-md bg-black px-5 text-sm font-medium text-white"
              >
                Browse Shop
              </Link>
            </div>
          ) : (
            <div className="mt-6 space-y-3">
              {orders.map((order) => (
                <Link
                  key={order.externalId}
                  href={`/account/orders/${encodeURIComponent(order.externalId)}`}
                  className="flex flex-col gap-3 rounded-lg border border-zinc-200 px-4 py-4 transition-colors hover:border-black sm:flex-row sm:items-center sm:justify-between sm:px-5"
                >
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium text-black">
                      {order.externalId}
                    </p>
                    <p className="mt-0.5 text-xs text-zinc-400">
                      {formatDate(order.createdAt)} &middot;{" "}
                      {order.lineItems.length} item
                      {order.lineItems.length > 1 ? "s" : ""}
                    </p>
                  </div>
                  <div className="flex w-full items-center justify-between gap-3 sm:ml-4 sm:w-auto sm:gap-4">
                    <span className="whitespace-nowrap text-sm font-semibold text-black">
                      {formatOrderAmount(order)}
                    </span>
                    <div className="flex flex-wrap items-center justify-end gap-1.5">
                      {order.status === "PAID" && (
                        <ShipmentBadge status={order.fulfillmentStatus} />
                      )}
                      <span
                        className={`inline-flex shrink-0 rounded-full px-2.5 py-0.5 text-[11px] font-semibold uppercase tracking-wider ${statusStyles[order.status] ?? "bg-zinc-100 text-zinc-500"}`}
                      >
                        {statusLabels[order.status] ?? order.status}
                      </span>
                    </div>
                  </div>
                </Link>
              ))}
            </div>
          )}

          {totalPages > 1 && (
            <nav
              aria-label="Navigasi halaman pesanan"
              className="mt-6 flex items-center justify-between gap-4 text-sm"
            >
              {page > 1 ? (
                <Link
                  href={`/account?page=${page - 1}`}
                  className="inline-flex h-9 items-center rounded-md border border-zinc-300 px-4 text-black transition-colors hover:border-black"
                >
                  Sebelumnya
                </Link>
              ) : (
                <span className="inline-flex h-9 items-center rounded-md border border-zinc-200 px-4 text-zinc-300">
                  Sebelumnya
                </span>
              )}
              <span className="text-xs text-zinc-500">
                Halaman {page} dari {totalPages} ({totalOrders} pesanan)
              </span>
              {page < totalPages ? (
                <Link
                  href={`/account?page=${page + 1}`}
                  className="inline-flex h-9 items-center rounded-md border border-zinc-300 px-4 text-black transition-colors hover:border-black"
                >
                  Berikutnya
                </Link>
              ) : (
                <span className="inline-flex h-9 items-center rounded-md border border-zinc-200 px-4 text-zinc-300">
                  Berikutnya
                </span>
              )}
            </nav>
          )}
        </div>
      </div>
    </main>
  );
}
