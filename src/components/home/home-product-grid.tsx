import type { Product } from "@/lib/products";
import { NewArrivalCard } from "@/components/home/new-arrival-card";

function EditorialTile({
  title,
  description,
}: {
  title: string;
  description: string;
}) {
  return (
    <div className="flex min-h-full flex-col justify-center py-8 md:py-0 mx-auto">
      <h2 className="relative flex w-fit flex-col text-[clamp(2rem,3.1vw,3.5rem)] font-medium leading-[0.82] tracking-[-0.075em]">
        {title === "New Arrival" ? (
          <>
            <span>New</span>
            <span>Arrival</span>
          </>
        ) : (
          <>
            <span>Fea</span>
            <span>tured</span>
          </>
        )}
        <span
          aria-hidden
          className="absolute -right-[0.38em] bottom-[0.08em] h-[0.24em] w-[0.24em] bg-black"
          style={{ clipPath: "polygon(0 100%, 100% 100%, 100% 0)" }}
        />
      </h2>
      <p className="mt-4 max-w-[13rem] text-[11px] leading-tight text-neutral-500 sm:text-xs">
        {description}
      </p>
    </div>
  );
}

export function HomeProductGrid({ products }: { products: Product[] }) {
  const newArrivals = products.slice(0, 4);
  const featured = products.slice(0, 9);
  const gridClass =
    "grid grid-cols-2 items-stretch gap-x-4 gap-y-10 sm:grid-cols-3 sm:gap-x-5 lg:grid-cols-5 lg:gap-x-6 lg:gap-y-12";

  return (
    <section
      aria-label="Shop the collection"
      id="catalog"
      className="relative z-10 bg-white px-[5.8vw] pb-[9vh] pt-[8vh] text-black"
    >
      <div className={gridClass}>
        {newArrivals.slice(0, 3).map((product) => (
          <NewArrivalCard key={`arrival-${product.id}`} product={product} />
        ))}
        <EditorialTile
          title="New Arrival"
          description="Discover the latest pieces from the collection."
        />
        {newArrivals.slice(3, 4).map((product) => (
          <NewArrivalCard key={`arrival-${product.id}`} product={product} />
        ))}
      </div>

      <div className={`${gridClass} mt-10 sm:mt-12`}>
        <EditorialTile
          title="Featured"
          description="Selected pieces made to stand out."
        />
        {featured.map((product) => (
          <NewArrivalCard key={`featured-${product.id}`} product={product} />
        ))}
      </div>
    </section>
  );
}
