"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import { AnimatePresence, motion } from "framer-motion";
import { Logo } from "@/components/logo";

const DEFAULT_HERO_IMAGES = [
  "/images/hero/hero-1.jpg",
  "/images/hero/hero-2.jpg",
  "/images/hero/hero-3.jpg",
  "/images/hero/hero-4.jpg",
  "/images/hero/hero-5.jpg",
  "/images/teams/boys_track_header.jpg",
];

interface HeroSlideshowProps {
  images?: string[];
}

export function HeroSlideshow({ images }: HeroSlideshowProps) {
  const activeImages =
    images && images.length > 0 ? images : DEFAULT_HERO_IMAGES;
  const [index, setIndex] = useState(0);

  // Preload all carousel images eagerly so rotations have zero flash or delay
  useEffect(() => {
    if (typeof window !== "undefined") {
      activeImages.forEach((src) => {
        const img = new window.Image();
        img.src = src;
      });
    }
  }, [activeImages]);

  useEffect(() => {
    if (activeImages.length < 2) {
      return;
    }
    const timer = setInterval(() => {
      setIndex((i) => (i + 1) % activeImages.length);
    }, 4500);
    return () => clearInterval(timer);
  }, [activeImages.length]);

  if (activeImages.length === 0) {
    return (
      <div className="relative flex h-64 w-full max-w-md items-center justify-center overflow-hidden rounded-2xl border-2 border-maroon bg-gradient-to-br from-navy to-navy-light shadow-xl md:h-80">
        <Logo size={64} />
      </div>
    );
  }

  const currentImage: string =
    activeImages[index] ?? activeImages[0] ?? DEFAULT_HERO_IMAGES[0] ?? "";

  return (
    <div className="relative h-64 w-full max-w-md overflow-hidden rounded-2xl border-2 border-maroon bg-navy shadow-xl md:h-80">
      {/* Hidden eager preloading for all slideshow images */}
      <div className="hidden" aria-hidden="true">
        {activeImages.map((src) => (
          <Image
            key={src}
            src={src}
            alt=""
            width={10}
            height={10}
            priority
          />
        ))}
      </div>
      <AnimatePresence mode="sync">
        <motion.div
          key={currentImage}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.9, ease: "easeInOut" }}
          className="absolute inset-0"
        >
          <Image
            src={currentImage}
            alt="Belmont Marauders varsity athletics action"
            fill
            sizes="(max-width: 768px) 100vw, 448px"
            className="object-cover"
            priority
          />
        </motion.div>
      </AnimatePresence>
      <div className="pointer-events-none absolute inset-0 z-10 bg-gradient-to-t from-black/60 via-transparent to-black/20" />
      {activeImages.length > 1 && (
        <div className="absolute bottom-3 left-1/2 z-20 flex -translate-x-1/2 gap-1.5">
          {activeImages.map((src, i) => (
            <button
              key={src}
              type="button"
              onClick={() => setIndex(i)}
              aria-label={`Go to slide ${i + 1}`}
              className={`h-2 rounded-full transition-all ${
                i === index ? "w-6 bg-white" : "w-2 bg-white/50 hover:bg-white/80"
              }`}
            />
          ))}
        </div>
      )}
    </div>
  );
}
