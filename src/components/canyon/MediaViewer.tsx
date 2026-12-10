"use client";

import { useEffect } from "react";
import type { TripMediaItem } from "@/types/canyon";
import ZoomableImage from "@/components/canyon/ZoomableImage";

interface MediaViewerProps {
  /** All media for the current trip, in display order (time ascending). */
  items: TripMediaItem[];
  activeId: string;
  onClose: () => void;
  onNavigate: (id: string) => void;
}

/** Google Drive's /view page can't be embedded; /preview can. */
function toDrivePreviewUrl(url: string): string {
  return url.replace(/\/view(\?.*)?$/, "/preview");
}

/**
 * Docked split-view media viewer: on desktop it occupies a fixed panel on
 * the right edge of the viewport so the map (on the left) stays visible and
 * operable; on mobile it's a bottom sheet so the top of the map stays
 * visible. This is deliberately NOT a full-screen takeover.
 */
export default function MediaViewer({ items, activeId, onClose, onNavigate }: MediaViewerProps) {
  const index = items.findIndex((item) => item.id === activeId);
  const active = items[index];
  const hasPrev = index > 0;
  const hasNext = index < items.length - 1;

  useEffect(() => {
    function handleKey(e: KeyboardEvent) {
      if (e.key === "Escape") onClose();
      if (e.key === "ArrowLeft" && index > 0) onNavigate(items[index - 1].id);
      if (e.key === "ArrowRight" && index < items.length - 1) onNavigate(items[index + 1].id);
    }
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [index, items, onClose, onNavigate]);

  if (!active) return null;

  return (
    <div className="fixed inset-x-0 bottom-0 z-[1500] flex h-[58vh] flex-col bg-[#0B0F0A] shadow-[0_-8px_30px_rgba(0,0,0,0.45)] md:inset-y-0 md:left-auto md:right-0 md:h-auto md:w-[min(560px,50vw)] md:rounded-l-xl md:shadow-[-8px_0_30px_rgba(0,0,0,0.45)]">
      <div className="flex shrink-0 items-center justify-between border-b border-white/10 px-4 py-2">
        <span className="text-xs text-white/70">
          {active.taken_at
            ? new Date(active.taken_at).toLocaleString("zh-TW", { hour12: false })
            : active.media_type === "video"
              ? "影片"
              : "照片"}
          {" · "}
          {index + 1} / {items.length}
        </span>
        <button
          type="button"
          onClick={onClose}
          aria-label="關閉"
          className="text-2xl leading-none text-white/80 transition-colors hover:text-white"
        >
          ✕
        </button>
      </div>

      <div className="relative min-h-0 flex-1 overflow-hidden bg-black">
        {active.media_type === "photo" && active.file_url ? (
          <ZoomableImage src={active.file_url} alt={active.caption ?? "溪降照片"} />
        ) : active.media_type === "video" && active.external_url ? (
          <iframe
            key={active.id}
            src={toDrivePreviewUrl(active.external_url)}
            className="h-full w-full"
            allow="autoplay; fullscreen"
            allowFullScreen
          />
        ) : (
          <div className="flex h-full items-center justify-center text-sm text-white/60">
            尚未提供影片連結
          </div>
        )}

        {hasPrev && (
          <button
            type="button"
            onClick={() => onNavigate(items[index - 1].id)}
            aria-label="上一筆"
            className="absolute left-2 top-1/2 -translate-y-1/2 text-3xl leading-none text-white/70 transition-colors hover:text-white"
          >
            ‹
          </button>
        )}
        {hasNext && (
          <button
            type="button"
            onClick={() => onNavigate(items[index + 1].id)}
            aria-label="下一筆"
            className="absolute right-2 top-1/2 -translate-y-1/2 text-3xl leading-none text-white/70 transition-colors hover:text-white"
          >
            ›
          </button>
        )}
      </div>
    </div>
  );
}
