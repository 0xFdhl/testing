import { HomeProductGrid } from "@/components/home/home-product-grid";
import { HeroStatic } from "@/components/home/hero-static";
import { HeroWordmark } from "@/components/home/hero-wordmark";
import { Navbar } from "@/components/layout/navbar";
import { getNewArrivals } from "@/lib/products/db";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const newArrivalProducts = await getNewArrivals();
  return (
    <main id="main-content" className="relative bg-white">
      <Navbar variant="transparent" layout="hero" />
      <div className="relative isolate z-0">
        <HeroStatic />
        <HeroWordmark />
      </div>
      <HomeProductGrid products={newArrivalProducts.slice(0, 13)} />
    </main>
  );
}
