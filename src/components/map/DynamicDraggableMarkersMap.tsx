"use client";

import dynamic from "next/dynamic";
import type { DraggableMarkersMapProps } from "@/components/map/DraggableMarkersMap";

const DraggableMarkersMap = dynamic(
  () => import("@/components/map/DraggableMarkersMap"),
  {
    ssr: false,
    loading: () => (
      <div className="flex h-full w-full items-center justify-center bg-[#DCE7D3] text-sm text-[#3E4E3D]">
        地圖載入中...
      </div>
    ),
  },
);

export default function DynamicDraggableMarkersMap(props: DraggableMarkersMapProps) {
  return <DraggableMarkersMap {...props} />;
}
