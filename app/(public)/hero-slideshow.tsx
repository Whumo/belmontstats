"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import { Logo } from "@/components/logo";

/** Auto-rotating action-photo slideshow (docs/v1/v1-design.md hero pattern) — plain CSS crossfade, no animation library. */
export function HeroSlideshow({ images }: { images: string[] }) {
  const [index, setIndex] = useState(0);

  useEffect(() => {
    if (images.length < 2) {
      return;
    }
    const timer = setInterval(() => {
      setIndex((i) => (i + 1) % images.length);
    }, 4000);
    return () => clearInterval(timer);
  }, [images.length]);

  if (images.length === 0) {
    return (
      <div className="relative flex h-64 w-full max-w-sm items-center justify-center overflow-hidden rounded-2xl border-2 border-maroon bg-gradient-to-br from-navy to-navy-light shadow-xl md:h-80">
        <Logo size={64} />
      </div>
    );
  }

  return (
    <div className="relative h-64 w-full max-w-sm overflow-hidden rounded-2xl border-2 border-maroon bg-navy shadow-xl md:h-80">
      {images.map((src, i) => (
        <Image
          key={src}
          src={src}
          alt=""
          fill
          sizes="384px"
          className="object-cover transition-opacity duration-1000"
          style={{ opacity: i === index ? 1 : 0 }}
          priority={i === 0}
        />
      ))}
      {images.length > 1 && (
        <div className="absolute bottom-3 left-1/2 flex -translate-x-1/2 gap-1.5">
          {images.map((src, i) => (
            <span
              key={src}
              className={`h-1.5 w-1.5 rounded-full ${i === index ? "bg-white" : "bg-white/40"}`}
            />
          ))}
        </div>
      )}
    </div>
  );
}
