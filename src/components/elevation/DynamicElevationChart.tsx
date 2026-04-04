"use client";

import dynamic from "next/dynamic";

const ElevationChart = dynamic(() => import("@/components/elevation/ElevationChart"), {
  ssr: false,
  loading: () => (
    <div className="flex h-[308px] w-full items-center justify-center rounded-xl border border-[#C9D4BE] bg-[#EEF4EA] text-sm text-[#8A9E87]">
      海拔圖載入中...
    </div>
  ),
});

interface DynamicElevationChartProps {
  gpxData: string;
}

export default function DynamicElevationChart({ gpxData }: DynamicElevationChartProps) {
  return <ElevationChart gpxData={gpxData} />;
}
