"use client";

import { useMemo } from "react";
import {
  Area,
  AreaChart,
  Brush,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
  ReferenceLine,
  ReferenceDot,
} from "recharts";
import { elevationPoints, type ElevationPoint } from "@/lib/map/track-inspection";

// ── Chart data ─────────────────────────────────────────────────────────────

interface ChartPoint {
  distKm: number;
  ele: number;
  slope: number;
  lat: number;
  lng: number;
  time: string | null;
}

// ── Helpers ─────────────────────────────────────────────────────────────────

function formatTrackTime(iso: string | null): string | null {
  if (!iso) return null;
  try {
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return null;
    const hh = String(d.getHours()).padStart(2, "0");
    const mm = String(d.getMinutes()).padStart(2, "0");
    return `${hh}:${mm}`;
  } catch {
    return null;
  }
}

// ── Tooltip ────────────────────────────────────────────────────────────────

function ElevationTooltip({
  active,
  payload,
}: {
  active?: boolean;
  payload?: Array<{ payload: ChartPoint }>;
}) {
  if (!active || !payload?.length) return null;
  const d = payload[0].payload;
  const timeStr = formatTrackTime(d.time);
  return (
    <div className="rounded border border-[#B8C9B0] bg-white/90 px-3 py-2 text-xs shadow-md backdrop-blur-sm">
      {timeStr && (
        <p className="text-[#5D725B]">
          時間：<span className="font-semibold text-[#1D2B1D]">{timeStr}</span>
        </p>
      )}
      <p className="text-[#5D725B]">
        距離：<span className="font-semibold text-[#1D2B1D]">{d.distKm.toFixed(2)} km</span>
      </p>
      <p className="text-[#5D725B]">
        海拔：<span className="font-semibold text-[#1D2B1D]">{Math.round(d.ele)} m</span>
      </p>
      <p className="text-[#5D725B]">
        坡度：
        <span className="font-semibold text-[#1D2B1D]">
          {d.slope >= 0 ? "+" : ""}
          {d.slope.toFixed(1)} %
        </span>
      </p>
    </div>
  );
}

// ── Main component ─────────────────────────────────────────────────────────

export interface HoverPoint {
  lat: number;
  lng: number;
  time: string | null;
  distKm?: number;
  ele?: number;
}

export interface ElevationChartProps {
  gpxData: string;
  /** Called with the lat/lng/time on the track corresponding to cursor position */
  onHoverPoint?: (point: HoverPoint | null) => void;
  activePoint?: HoverPoint | null;
  /** Compact mode for overlay on map */
  overlay?: boolean;
  /** Smaller layout for touch devices */
  mobileCompact?: boolean;
  /** Special compact style for mobile info sheet */
  compactMode?: "default" | "sheet";
}

export default function ElevationChart({
  gpxData,
  onHoverPoint,
  activePoint,
  overlay = false,
  mobileCompact = false,
  compactMode = "default",
}: ElevationChartProps) {
  const chartData = useMemo(() => {
    const points = elevationPoints(gpxData).filter((point) => Number.isFinite(point.ele));
    const step = Math.max(1, Math.ceil(points.length / 1000));
    return points.filter((point, index) => index % step === 0 || index === points.length - 1
      || point.segment !== points[index - 1]?.segment || point.segment !== points[index + 1]?.segment);
  }, [gpxData]);

  if (chartData.length === 0) {
    return (
      <div className="flex h-32 items-center justify-center text-sm text-[#8A9E87]">
        無法讀取海拔資料
      </div>
    );
  }

  const eles = chartData.map((d) => d.ele);
  const minEle = Math.min(...eles);
  const maxEle = Math.max(...eles);
  const padding = Math.max(20, Math.round((maxEle - minEle) * 0.08));
  const yMin = Math.floor((minEle - padding) / 50) * 50;
  const yMax = Math.ceil((maxEle + padding) / 50) * 50;

  const compactOverlay = overlay && mobileCompact;
  const sheetCompact = !overlay && mobileCompact && compactMode === "sheet";
  const svgHeight = sheetCompact ? 180 : compactOverlay ? 156 : overlay ? 192 : 280;
  const xAxisHeight = sheetCompact ? 24 : compactOverlay ? 22 : overlay ? 26 : 36;
  const brushHeight = sheetCompact ? 0 : compactOverlay ? 18 : overlay ? 22 : 28;
  const chartMargin = overlay
    ? compactOverlay
      ? { top: 4, right: 4, left: 0, bottom: 4 }
      : { top: 4, right: 10, left: 2, bottom: 0 }
    : sheetCompact
      ? { top: 10, right: 10, left: 4, bottom: 0 }
      : { top: 10, right: 16, left: 8, bottom: 0 };

  return (
    <div style={{ position: "relative" }}
        className={
          overlay
          ? compactOverlay
            ? "w-full overflow-hidden bg-white/95 px-0.5 pt-0.5 backdrop-blur-sm"
            : "w-full overflow-hidden bg-white/95 px-1 pt-1 backdrop-blur-sm"
          : sheetCompact
            ? "w-full bg-[#FFFEF8] px-2 py-2"
            : "w-full rounded-xl border border-[#C9D4BE] bg-[#EEF4EA] p-4"
      }
    >
      <ResponsiveContainer width="100%" height={svgHeight}>
        <AreaChart
          data={chartData}
          margin={chartMargin}
          onMouseMove={(state) => {
            if (!onHoverPoint) return;
            const raw = state.activePayload?.[0]?.payload as ChartPoint | undefined;
            if (!raw) return;
            if (typeof raw.lat === "number" && typeof raw.lng === "number") {
              onHoverPoint(raw as ElevationPoint);
            }
          }}
          onMouseLeave={() => onHoverPoint?.(null)}
        >
          <defs>
            <linearGradient id="elevGradient" x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor="#4D9C5B" stopOpacity={0.35} />
              <stop offset="95%" stopColor="#4D9C5B" stopOpacity={0.05} />
            </linearGradient>
          </defs>

          <CartesianGrid strokeDasharray="3 3" stroke="#C5D6BE" vertical={false} />

          <XAxis
            dataKey="distKm"
            type="number"
            domain={["dataMin", "dataMax"]}
            tickFormatter={(v: number) => v.toFixed(1)}
            label={{ value: "距離 (km)", position: "insideBottom", offset: compactOverlay ? 0 : -2, fontSize: sheetCompact || compactOverlay ? 9 : 10, fill: "#5D725B" }}
            tick={{ fontSize: sheetCompact || compactOverlay ? 9 : 10, fill: "#5D725B" }}
            tickLine={false}
            height={xAxisHeight}
            minTickGap={sheetCompact || compactOverlay ? 18 : 8}
          />

          <YAxis
            domain={[yMin, yMax]}
            tickFormatter={(v: number) => String(v)}
            label={{ value: "海拔 (m)", angle: -90, position: "insideLeft", offset: compactOverlay ? 2 : overlay ? 8 : sheetCompact ? 6 : 12, fontSize: sheetCompact || compactOverlay ? 9 : 10, fill: "#5D725B" }}
            tick={{ fontSize: sheetCompact || compactOverlay ? 9 : 10, fill: "#5D725B" }}
            tickLine={false}
            width={sheetCompact ? 38 : compactOverlay ? 34 : overlay ? 48 : 56}
          />

          <Tooltip content={<ElevationTooltip />} />
          {activePoint?.distKm !== undefined && activePoint.ele !== undefined && (
            <ReferenceLine x={activePoint.distKm} stroke="#E8003D" strokeDasharray="3 3" />
          )}
          {activePoint?.distKm !== undefined && Number.isFinite(activePoint.ele) && (
            <ReferenceDot x={activePoint.distKm} y={activePoint.ele} r={5} fill="#E8003D" stroke="white" />
          )}

          <Area
            type="monotone"
            dataKey="ele"
            stroke="#3D8048"
            strokeWidth={1.5}
            fill="url(#elevGradient)"
            dot={false}
            activeDot={{ r: 3, fill: "#3D8048", stroke: "#fff", strokeWidth: 2 }}
            isAnimationActive={false}
          />

          {!sheetCompact && (
            <Brush
              dataKey="distKm"
              height={brushHeight}
              stroke="#9DB69A"
              fill="#DCE7D3"
              travellerWidth={8}
              tickFormatter={(v: number) => (typeof v === "number" ? v.toFixed(1) : "")}
            />
          )}
        </AreaChart>
      </ResponsiveContainer>
      {activePoint?.distKm !== undefined && (
        <p className="absolute right-2 top-1 rounded bg-white/95 px-2 py-1 text-[11px] text-[#1D2B1D] pointer-events-none" data-testid="track-inspection-readout">
          {activePoint.distKm.toFixed(2)} km · 海拔 {Number.isFinite(activePoint.ele) ? `${Math.round(activePoint.ele!)} m` : "無資料"}
          {" · "}{activePoint.lat.toFixed(5)}, {activePoint.lng.toFixed(5)}
        </p>
      )}
    </div>
  );
}
