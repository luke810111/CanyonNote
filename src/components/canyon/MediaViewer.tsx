"use client";

import { useEffect, useRef, useState } from "react";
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

const MOBILE_QUERY = "(max-width: 767px)";
const DESKTOP_SIZE_KEY = "canyonnote.mediaViewer.widthPx";
const MOBILE_SIZE_KEY = "canyonnote.mediaViewer.heightPx";
const DEFAULT_DESKTOP_WIDTH = 560;
const DEFAULT_MOBILE_HEIGHT_RATIO = 0.58;

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

/** Drag-to-resize handle + state, shared between the desktop (width) and mobile (height) layouts. */
function useResizablePanel() {
  const [isMobile, setIsMobile] = useState(false);
  const [size, setSize] = useState<number | null>(null);
  const sizeRef = useRef(size);
  sizeRef.current = size;
  const dragStart = useRef<{ pointer: number; size: number } | null>(null);

  useEffect(() => {
    const mql = window.matchMedia(MOBILE_QUERY);
    const sync = (mobile: boolean) => {
      setIsMobile(mobile);
      const stored = Number(localStorage.getItem(mobile ? MOBILE_SIZE_KEY : DESKTOP_SIZE_KEY));
      if (stored > 0) {
        setSize(stored);
      } else {
        setSize(mobile ? window.innerHeight * DEFAULT_MOBILE_HEIGHT_RATIO : Math.min(DEFAULT_DESKTOP_WIDTH, window.innerWidth * 0.5));
      }
    };
    sync(mql.matches);
    const handleChange = (e: MediaQueryListEvent) => sync(e.matches);
    mql.addEventListener("change", handleChange);
    return () => mql.removeEventListener("change", handleChange);
  }, []);

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (sizeRef.current === null) return;
    (e.currentTarget as Element).setPointerCapture(e.pointerId);
    dragStart.current = { pointer: isMobile ? e.clientY : e.clientX, size: sizeRef.current };
    document.body.style.userSelect = "none";
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!dragStart.current) return;
    if (isMobile) {
      // Dragging the top handle down should shrink the bottom sheet, and vice versa.
      const delta = dragStart.current.pointer - e.clientY;
      const next = clamp(dragStart.current.size + delta, window.innerHeight * 0.25, window.innerHeight * 0.9);
      setSize(next);
    } else {
      // Panel is docked to the right edge; dragging the left handle left should widen it.
      const delta = dragStart.current.pointer - e.clientX;
      const next = clamp(dragStart.current.size + delta, 320, Math.min(window.innerWidth - 240, window.innerWidth * 0.85));
      setSize(next);
    }
  };

  const handlePointerUp = () => {
    if (!dragStart.current) return;
    dragStart.current = null;
    document.body.style.userSelect = "";
    if (sizeRef.current !== null) {
      localStorage.setItem(isMobile ? MOBILE_SIZE_KEY : DESKTOP_SIZE_KEY, String(Math.round(sizeRef.current)));
    }
  };

  return { isMobile, size, handlePointerDown, handlePointerMove, handlePointerUp };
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
  const { isMobile, size, handlePointerDown, handlePointerMove, handlePointerUp } = useResizablePanel();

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
    <div
      className="fixed inset-x-0 bottom-0 z-[1500] flex flex-col bg-[#0B0F0A] shadow-[0_-8px_30px_rgba(0,0,0,0.45)] md:inset-y-0 md:left-auto md:right-0 md:rounded-l-xl md:shadow-[-8px_0_30px_rgba(0,0,0,0.45)]"
      style={
        size === null
          ? undefined
          : isMobile
            ? { height: size }
            : { width: size }
      }
    >
      {/* Drag handle: top edge on mobile (resizes height), left edge on desktop (resizes width) */}
      <div
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        className="absolute left-0 right-0 top-0 z-10 flex h-3 touch-none items-center justify-center hover:bg-white/5 md:bottom-0 md:left-0 md:right-auto md:top-0 md:h-auto md:w-3 md:cursor-col-resize"
        style={{ cursor: isMobile ? "row-resize" : undefined }}
      >
        <div className="h-1 w-10 rounded-full bg-white/25 md:h-10 md:w-1" />
      </div>

      <div className="flex shrink-0 items-center justify-between border-b border-white/10 px-4 py-2 pt-3 md:pl-5">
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
