import Image from "next/image";

export function HeroStatic() {
  return (
    <section
      aria-label="Discover the collection"
      className="relative z-0 flex h-svh w-full shrink-0 items-center justify-center overflow-hidden bg-white"
    >
      <div className="relative h-[74svh] max-h-[640px] w-[min(82vw,480px)]">
        <Image
          src="/products/varcasvi/Fire%20man%20claps%20jacket%20-%20Jill%20valentine%20.webp"
          alt=""
          fill
          priority
          sizes="(max-width: 768px) 82vw, 480px"
          className="object-contain object-center"
        />
      </div>
    </section>
  );
}
