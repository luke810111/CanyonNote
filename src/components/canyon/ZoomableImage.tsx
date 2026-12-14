"use client";

import { useEffect, useRef, useState } from "react";

interface ZoomableImageProps {
  src: string;
  alt: string;
}

const MIN_SCALE = 1;
const MAX_SCALE = 4;

function clampScale(scale: number): number {
  return Math.min(MAX_SCALE, Math.max(MIN_SCALE, scale));
}

/**
 * A full-bleed image viewer with mouse-wheel zoom (centered on the cursor),
 * drag-to-pan once zoomed, double-click/tap to toggle zoom, and touch pinch
 * zoom. Resets whenever `src` changes (i.e. the user navigates to another
 * photo).
 */
export default function ZoomableImage({ src, alt }: ZoomableImageProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(1);
  const [offset, setOffset] = useState({ x: 0, y: 0 });

  const scaleRef = useRef(scale);
  const offsetRef = useRef(offset);
  scaleRef.current = scale;
  offsetRef.current = offset;

  const pointers = useRef<Map<number, { x: number; y: number }>>(new Map());
  const dragStart = useRef<{ x: number; y: number; offset: { x: number; y: number } } | null>(null);
  const pinchStart = useRef<{ dist: number; scale: number; midpoint: { x: number; y: number } } | null>(null);
  const isInteracting = useRef(false);

  // Reset zoom/pan whenever the photo changes.
  useEffect(() => {
    setScale(1);
    setOffset({ x: 0, y: 0 });
  }, [src]);

  const zoomAt = (clientX: number, clientY: number, nextScaleRaw: number) => {
    const el = containerRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const cx = clientX - rect.left - rect.width / 2;
    const cy = clientY - rect.top - rect.height / 2;

    const prevScale = scaleRef.current;
    const nextScale = clampScale(nextScaleRaw);

    if (nextScale === MIN_SCALE) {
      setScale(MIN_SCALE);
      setOffset({ x: 0, y: 0 });
      return;
    }

    const ratio = nextScale / prevScale;
    const prevOffset = offsetRef.current;
    const nextOffset = {
      x: cx - (cx - prevOffset.x) * ratio,
      y: cy - (cy - prevOffset.y) * ratio,
    };
    setScale(nextScale);
    setOffset(nextOffset);
  };

  // Wheel must be a native, non-passive listener so preventDefault() works
  // (React attaches wheel handlers as passive by default).
  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    const handleWheel = (e: WheelEvent) => {
      e.preventDefault();
      const factor = Math.exp(-e.deltaY * 0.0015);
      zoomAt(e.clientX, e.clientY, scaleRef.current * factor);
    };

    el.addEventListener("wheel", handleWheel, { passive: false });
    return () => el.removeEventListener("wheel", handleWheel);
  }, []);

  const handleDoubleClick = (e: React.MouseEvent<HTMLDivElement>) => {
    if (scaleRef.current > MIN_SCALE) {
      setScale(MIN_SCALE);
      setOffset({ x: 0, y: 0 });
    } else {
      zoomAt(e.clientX, e.clientY, 2.5);
    }
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    (e.currentTarget as Element).setPointerCapture(e.pointerId);
    pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    isInteracting.current = true;

    if (pointers.current.size === 1 && scaleRef.current > MIN_SCALE) {
      dragStart.current = { x: e.clientX, y: e.clientY, offset: offsetRef.current };
    } else if (pointers.current.size === 2) {
      const pts = [...pointers.current.values()];
      const dist = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
      pinchStart.current = {
        dist,
        scale: scaleRef.current,
        midpoint: { x: (pts[0].x + pts[1].x) / 2, y: (pts[0].y + pts[1].y) / 2 },
      };
      dragStart.current = null;
    }
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!pointers.current.has(e.pointerId)) return;
    pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });

    if (pointers.current.size === 2 && pinchStart.current) {
      const pts = [...pointers.current.values()];
      const dist = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
      const nextScale = pinchStart.current.scale * (dist / pinchStart.current.dist);
      zoomAt(pinchStart.current.midpoint.x, pinchStart.current.midpoint.y, nextScale);
      return;
    }

    if (dragStart.current && scaleRef.current > MIN_SCALE) {
      const dx = e.clientX - dragStart.current.x;
      const dy = e.clientY - dragStart.current.y;
      setOffset({ x: dragStart.current.offset.x + dx, y: dragStart.current.offset.y + dy });
    }
  };

  const endPointer = (e: React.PointerEvent<HTMLDivElement>) => {
    pointers.current.delete(e.pointerId);
    if (pointers.current.size < 2) pinchStart.current = null;
    if (pointers.current.size === 0) {
      dragStart.current = null;
      isInteracting.current = false;
    }
  };

  return (
    <div
      ref={containerRef}
      className="relative h-full w-full touch-none select-none overflow-hidden"
      onDoubleClick={handleDoubleClick}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={endPointer}
      onPointerCancel={endPointer}
      onPointerLeave={endPointer}
      style={{ cursor: scale > MIN_SCALE ? "grab" : "default" }}
    >
      <img
        src={src}
        alt={alt}
        draggable={false}
        className="h-full w-full object-contain"
        style={{
          transform: `translate(${offset.x}px, ${offset.y}px) scale(${scale})`,
          transformOrigin: "center center",
          transition: isInteracting.current ? "none" : "transform 0.08s linear",
        }}
      />
    </div>
  );
}
