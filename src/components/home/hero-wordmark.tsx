"use client";

import Link from "next/link";
import { motion, useReducedMotion, useScroll, useSpring, useTransform } from "framer-motion";
import { useLayoutEffect, useRef, useState } from "react";

const HERO_WORDMARK_EASE = [0.4, 0, 0.2, 1] as const;

export function HeroWordmark() {
  const titleRef = useRef<HTMLHeadingElement>(null);
  const [heroHeight, setHeroHeight] = useState(720);
  const [titleEndY, setTitleEndY] = useState(-300);
  const [smallTitleScale, setSmallTitleScale] = useState(0.14);
  const prefersReducedMotion = useReducedMotion();
  const { scrollY } = useScroll();
  const smoothScrollY = useSpring(scrollY, {
    stiffness: 300,
    damping: 40,
    mass: 0.2,
  });
  const titleY = useTransform(
    smoothScrollY,
    [0, heroHeight * 0.12],
    [0, titleEndY],
    { clamp: true },
  );
  const titleScale = useTransform(
    smoothScrollY,
    [0, heroHeight * 0.12],
    [1, smallTitleScale],
    { clamp: true },
  );

  useLayoutEffect(() => {
    window.scrollTo(0, 0);

    const measure = () => {
      const height = window.innerHeight;
      setHeroHeight(height);
      const navbar = document.querySelector("header");
      const headerBottom = navbar?.getBoundingClientRect().bottom ?? 60;
      setTitleEndY(-(height / 2 - headerBottom - 32));
      const title = titleRef.current;
      if (!title) return;
      const fontSize = Number.parseFloat(window.getComputedStyle(title).fontSize);
      if (fontSize > 0) setSmallTitleScale(Math.min(1, 26 / fontSize));
    };

    measure();
    window.addEventListener("resize", measure);
    return () => window.removeEventListener("resize", measure);
  }, []);

  return (
    <div className="pointer-events-none fixed inset-0 z-[60] flex items-center justify-center">
      <motion.h1
        ref={titleRef}
        className="block select-none whitespace-nowrap font-sans text-[calc(clamp(3rem,14vw,12rem)_+_8px)] font-medium leading-[0.88] tracking-[-0.08em]"
        style={{
          y: prefersReducedMotion ? 0 : titleY,
          scale: prefersReducedMotion ? 1 : titleScale,
        }}
        animate={{ color: "#ffffff" }}
        transition={
          prefersReducedMotion
            ? { duration: 0 }
            : { duration: 0.35, ease: HERO_WORDMARK_EASE }
        }
      >
        <Link
          href="/"
          aria-label="Varcasvi home"
          className="pointer-events-auto rounded-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-current"
        >
          varcasvi_
        </Link>
      </motion.h1>
    </div>
  );
}
