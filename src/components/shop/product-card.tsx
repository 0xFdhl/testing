"use client";

import { motion } from "framer-motion";
import { NewArrivalCard } from "@/components/home/new-arrival-card";
import type { Product } from "@/lib/products";

type ProductCardProps = {
  product: Product;
  index?: number;
};

export function ProductCard({ product, index = 0 }: ProductCardProps) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, delay: index * 0.04, ease: "easeOut" }}
    >
      <NewArrivalCard product={product} />
    </motion.div>
  );
}
