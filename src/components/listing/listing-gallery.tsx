"use client";

import { useState } from "react";
import Image from "next/image";
import { ImageOff } from "lucide-react";

import { cn } from "@/lib/utils";

export interface ListingGalleryProps {
  images: string[];
  title: string;
}

/** Галерея объявления с переключением миниатюр и фолбэком без фото. */
export function ListingGallery({ images, title }: ListingGalleryProps) {
  const [requestedIndex, setRequestedIndex] = useState(0);
  const activeIndex = images.length > 0 ? Math.min(requestedIndex, images.length - 1) : 0;
  const current = images[activeIndex];

  return (
    <div>
      <div className="relative aspect-[4/3] overflow-hidden rounded-3xl border border-border bg-surface-muted shadow-card">
        {current ? (
          <Image
            key={current}
            src={current}
            alt={`${title} — фотография ${activeIndex + 1}`}
            fill
            priority
            sizes="(min-width: 1024px) 58vw, 100vw"
            className="object-cover"
          />
        ) : (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 bg-[radial-gradient(120%_100%_at_20%_0%,rgb(var(--accent)/0.12),transparent_60%),radial-gradient(100%_100%_at_100%_100%,rgb(var(--signal)/0.14),transparent_55%)] text-muted">
            <ImageOff className="h-10 w-10" aria-hidden="true" />
            <p className="text-sm font-medium">Фотографий нет</p>
            <p className="max-w-xs px-6 text-center text-xs leading-relaxed">
              Продавец не добавил снимки — попросите фото дефектов и комплекта перед сделкой.
            </p>
          </div>
        )}

        {images.length > 1 ? (
          <span className="absolute bottom-3 right-3 rounded-full bg-[#0B0F14]/65 px-2.5 py-1 text-[0.68rem] font-medium text-white backdrop-blur-sm">
            {activeIndex + 1} / {images.length}
          </span>
        ) : null}
      </div>

      {images.length > 1 ? (
        <div role="group" aria-label="Фотографии объявления" className="mt-3 flex gap-2 overflow-x-auto pb-1 scrollbar-none">
          {images.map((image, index) => (
            <button
              key={`${image}-${index}`}
              type="button"
              onClick={() => setRequestedIndex(index)}
              aria-label={`Показать фотографию ${index + 1} из ${images.length}`}
              aria-pressed={index === activeIndex}
              className={cn(
                "relative h-16 w-20 shrink-0 overflow-hidden rounded-xl border bg-surface-muted transition-[border-color,box-shadow] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-background",
                index === activeIndex
                  ? "border-accent ring-2 ring-accent/25"
                  : "border-border hover:border-input/70",
              )}
            >
              <Image
                src={image}
                alt=""
                fill
                sizes="80px"
                className="object-cover"
              />
            </button>
          ))}
        </div>
      ) : null}
    </div>
  );
}
