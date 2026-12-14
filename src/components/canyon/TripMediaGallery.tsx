"use client";

import { useEffect, useRef } from "react";
import type { TripMediaItem } from "@/types/canyon";

interface TripMediaGalleryProps {
  items: TripMediaItem[];
  selectedId: string | null;
  onSelect: (item: TripMediaItem) => void;
}

export default function TripMediaGallery({ items, selectedId, onSelect }: TripMediaGalleryProps) {
  const thumbnailRefs = useRef<Record<string, HTMLButtonElement | null>>({});

  useEffect(() => {
    if (selectedId) {
      thumbnailRefs.current[selectedId]?.scrollIntoView({
        behavior: "smooth",
        inline: "center",
        block: "nearest",
      });
    }
  }, [selectedId]);

  if (items.length === 0) return null;

  return (
    <div className="min-w-0 rounded-lg border border-[#D5DEC9] bg-[#FFFEF8] p-4">
      <h3 className="mb-3 text-sm font-semibold text-[#678264]">精彩時刻 · {items.length} 筆</h3>
      <div className="flex gap-2 overflow-x-auto pb-1">
        {items.map((item) => (
          <button
            key={item.id}
            ref={(el) => {
              thumbnailRefs.current[item.id] = el;
            }}
            type="button"
            onClick={() => onSelect(item)}
            aria-label={item.media_type === "video" ? "播放影片" : "查看照片"}
            className={`relative h-20 w-20 shrink-0 overflow-hidden rounded-md border-2 transition-colors ${
              selectedId === item.id ? "border-[#FF6B35]" : "border-transparent hover:border-[#C9D4BE]"
            }`}
          >
            {item.media_type === "photo" && item.file_url ? (
              <img
                src={item.file_url}
                alt={item.caption ?? "溪降照片"}
                className="h-full w-full object-cover"
              />
            ) : (
              <div className="flex h-full w-full items-center justify-center bg-[#1D2B1D] text-2xl">
                🎬
              </div>
            )}
            {item.media_type === "video" && (
              <span className="absolute bottom-1 right-1 rounded bg-black/60 px-1 text-[10px] leading-4 text-white">
                影片
              </span>
            )}
          </button>
        ))}
      </div>
    </div>
  );
}
