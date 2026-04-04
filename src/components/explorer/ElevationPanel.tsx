"use client";

import dynamic from "next/dynamic";

const ElevationChart = dynamic(() => import("@/components/elevation/ElevationChart"), {
  ssr: false,
  loading: () => (
    <div className="flex h-full w-full items-center justify-center text-sm text-[#8A9E87]">
      海拔圖載入中…
    </div>
  ),
});

interface ElevationPanelProps {
  gpxData: string;
}

export default function ElevationPanel({ gpxData }: ElevationPanelProps) {
  return (
    <div className="fixed bottom-0 left-0 right-0 h-48 md:h-56 bg-white border-t border-[#D5DEC9] z-[1001] shadow-lg overflow-hidden">
      <ElevationChart gpxData={gpxData} overlay />
    </div>
  );
}
