import { NewArrivalCard } from "@/components/home/new-arrival-card";
import type { Product } from "@/lib/products";

type YouMayLikeProps = {
  products: Product[];
};

export function YouMayLike({ products }: YouMayLikeProps) {
  if (products.length === 0) return null;
  return (
    <section className="border-t border-black/8 bg-white px-4 py-8 sm:px-6 md:px-10 md:py-10 lg:px-14">
      <h2 className="mb-4 text-[11px] font-bold tracking-[0.18em] text-black uppercase sm:mb-5 sm:text-xs">
        You may like
      </h2>
      <div className="grid w-full grid-cols-2 gap-x-4 gap-y-8 sm:grid-cols-3 sm:gap-x-5 md:grid-cols-4 md:gap-x-6 lg:grid-cols-5">
        {products.map((product) => (
          <NewArrivalCard key={product.id} product={product} />
        ))}
      </div>
    </section>
  );
}
