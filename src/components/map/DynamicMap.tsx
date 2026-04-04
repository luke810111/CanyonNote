"use client";

import dynamic from "next/dynamic";

import type { TileLayerId } from "@/lib/tile-layers";

const ClientMapContainer = dynamic(() => import("@/components/map/MapContainer"), {
  ssr: false,
  loading: () => (
    <div className="flex h-full w-full items-center justify-center bg-[#DCE7D3] text-sm text-[#3E4E3D]">
      地圖載入中...
    </div>
  ),
});

interface DynamicMapProps {
  gpxData: string;
  className?: string;
  color?: string;
  interactive?: boolean;
  hoveredPoint?: { lat: number; lng: number } | null;
  tileLayerId?: TileLayerId;
  waypoints?: Array<{
    id: string;
    lat: number;
    lng: number;
    type: string;
    name: string | null;
  }>;
}

export default function DynamicMap(props: DynamicMapProps) {
  return <ClientMapContainer {...props} />;
}
