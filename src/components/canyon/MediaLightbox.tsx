"use client";

import type { TripMediaItem } from "@/types/canyon";

interface MediaLightboxProps {
  /** Photo items only, in display order (used for prev/next navigation). */
  items: TripMediaItem[];
  activeId: string;
  onClose: () => void;
  onNavigate: (id: string) => void;
}

export default function MediaLightbox({ items, activeId, onClose, onNavigate }: MediaLightboxProps) {
  const index = items.findIndex((item) => item.id === activeId);
  const active = items[index];

  if (!active) return null;

  const hasPrev = index > 0;
  const hasNext = index < items.length - 1;

  return (
    <div
      className="fixed inset-0 z-[2000] flex items-center justify-center bg-black/90 p-4"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
    >
      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          onClose();
        }}
        aria-label="關閉"
        className="absolute right-4 top-4 text-3xl leading-none text-white/80 transition-colors hover:text-white"
      >
        ✕
      </button>

      {hasPrev && (
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onNavigate(items[index - 1].id);
          }}
          aria-label="上一張"
          className="absolute left-2 text-4xl leading-none text-white/70 transition-colors hover:text-white sm:left-6"
        >
          ‹
        </button>
      )}

      <img
        src={active.file_url ?? ""}
        alt={active.caption ?? "溪降照片"}
        className="max-h-[85vh] max-w-full rounded-lg object-contain"
        onClick={(e) => e.stopPropagation()}
      />

      {hasNext && (
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onNavigate(items[index + 1].id);
          }}
          aria-label="下一張"
          className="absolute right-2 text-4xl leading-none text-white/70 transition-colors hover:text-white sm:right-6"
        >
          ›
        </button>
      )}
    </div>
  );
}
