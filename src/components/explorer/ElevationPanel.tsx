"use client";

import { useState } from "react";
import dynamic from "next/dynamic";

import type { HoverPoint } from "@/components/elevation/ElevationChart";

const ElevationChart = dynamic(() => import("@/components/elevation/ElevationChart"), {
  ssr: false,
  loading: () => (
    <div className="flex h-full w-full items-center justify-center text-sm text-[#8A9E87]">
      海拔圖載入中…
    </div>
  ),
});

const CHART_BODY_HEIGHT = 222; // px — matches overlay svgHeight + padding

interface ElevationPanelProps {
  gpxData: string;
  onHoverPoint?: (point: HoverPoint | null) => void;
  activePoint?: HoverPoint | null;
  rightOffset?: number;
}

export default function ElevationPanel({ gpxData, onHoverPoint, activePoint, rightOffset = 0 }: ElevationPanelProps) {
  const [folded, setFolded] = useState(false);

  return (
    <div className="fixed bottom-0 left-0 z-[1000]" style={{ right: `${rightOffset}px` }}>
      {/* Chart body — slides in/out via max-height transition */}
      <div
        style={{
          maxHeight: folded ? 0 : CHART_BODY_HEIGHT,
          overflow: "hidden",
          transition: "max-height 0.3s ease-in-out",
        }}
      >
        <div className="bg-white border-t border-[#D5DEC9] shadow-lg">
          <ElevationChart gpxData={gpxData} onHoverPoint={onHoverPoint} activePoint={activePoint} overlay />
        </div>
      </div>

      {/* Fold handle — always visible */}
      <div className="flex h-8 items-center justify-center border-t border-[#B0C4A8] bg-white/82 backdrop-blur-sm pb-safe">
        <button
          onClick={() => setFolded((f) => !f)}
          aria-label={folded ? "展開海拔高度圖" : "收起海拔高度圖"}
          className="flex items-center gap-1.5 rounded px-3 py-0.5 text-xs text-[#5D725B] transition-colors hover:bg-[#EEF4EA] hover:text-[#1D2B1D]"
        >
          <span
            style={{
              display: "inline-block",
              transition: "transform 0.3s ease-in-out",
              transform: folded ? "rotate(0deg)" : "rotate(180deg)",
              fontSize: "10px",
            }}
          >
            ▲
          </span>
          <span className="font-medium tracking-wide">海拔高度圖</span>
        </button>
      </div>
    </div>
  );
}
