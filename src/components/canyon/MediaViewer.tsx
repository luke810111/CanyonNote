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
 * Media viewer panel. This is a plain content panel that fills whatever
 * space its parent gives it — the parent (CanyonDetailClient) is
 * responsible for the tabbed sidebar and resize handle.
 */
export default function MediaViewer({ items, activeId, onClose, onNavigate }: MediaViewerProps) {
  const index = items.findIndex((item) => item.id === activeId);
  const active = items[index];
  const hasPrev = index > 0;
  const hasNext = index < items.length - 1;

  useEffect(() => {
    function handleKey(e: KeyboardEvent) {
      if (e.defaultPrevented || (e.target instanceof Element
        && e.target.closest('input, select, textarea, [contenteditable="true"], [role="tab"], [role="separator"]'))) return;
      if (e.key === "Escape") onClose();
      if (e.key === "ArrowLeft" && index > 0) onNavigate(items[index - 1].id);
      if (e.key === "ArrowRight" && index < items.length - 1) onNavigate(items[index + 1].id);
    }
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [index, items, onClose, onNavigate]);

  if (!active) return null;

  return (
    <div className="flex h-full w-full flex-col bg-[#0B0F0A]">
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

      {active.media_type === "video" && active.caption && (
        <p className="shrink-0 whitespace-pre-wrap break-words border-b border-white/10 px-4 py-2 text-[11px] leading-relaxed text-white/70">
          {active.caption}
        </p>
      )}
      {active.media_type === "video" && active.external_url && (
        <a
          href={active.external_url}
          target="_blank"
          rel="noopener noreferrer"
          className="shrink-0 px-4 py-1 text-[11px] text-white/70 underline underline-offset-2 hover:text-white"
        >
          在 Google Drive 開啟影片 ↗
        </a>
      )}

      <div className="relative min-h-0 flex-1 overflow-hidden bg-black">
        {active.media_type === "photo" && active.file_url ? (
          <ZoomableImage src={active.file_url} alt={active.caption ?? "探訪照片"} />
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
