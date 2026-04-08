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
} from "recharts";

// ── Raw GPX parsing ────────────────────────────────────────────────────────

interface RawPoint {
  lat: number;
  lng: number;
  ele: number;
  time: string | null;
}

function parsePoints(gpxData: string): RawPoint[] {
  const points: RawPoint[] = [];
  const re = /<trkpt\s+lat="([^"]+)"\s+lon="([^"]+)">([\s\S]*?)<\/trkpt>/g;
  for (const m of gpxData.matchAll(re)) {
    const eleMatch = m[3].match(/<ele>([^<]+)<\/ele>/);
    const timeMatch = m[3].match(/<time>([^<]+)<\/time>/);
    points.push({
      lat: parseFloat(m[1]),
      lng: parseFloat(m[2]),
      ele: eleMatch ? parseFloat(eleMatch[1]) : 0,
      time: timeMatch ? timeMatch[1] : null,
    });
  }
  return points;
}

function haversineM(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const R = 6371000;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLon = ((lon2 - lon1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLon / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

// ── Chart data ─────────────────────────────────────────────────────────────

interface ChartPoint {
  distKm: number;
  ele: number;
  slope: number;
  lat: number;
  lng: number;
  time: string | null;
}

function buildChartData(points: RawPoint[], maxPoints = 500): ChartPoint[] {
  if (points.length === 0) return [];

  const dist: number[] = [0];
  for (let i = 1; i < points.length; i++) {
    dist.push(
      dist[i - 1] + haversineM(points[i - 1].lat, points[i - 1].lng, points[i].lat, points[i].lng),
    );
  }

  const step = Math.max(1, Math.ceil(points.length / maxPoints));
  const sampled: ChartPoint[] = [];

  for (let i = 0; i < points.length; i += step) {
    const j = Math.min(i + step, points.length - 1);
    const dDist = dist[j] - dist[i];
    const dEle = points[j].ele - points[i].ele;
    const slope = dDist > 0 ? Math.max(-100, Math.min(100, (dEle / dDist) * 100)) : 0;

    sampled.push({
      distKm: parseFloat((dist[i] / 1000).toFixed(3)),
      ele: Math.round(points[i].ele),
      slope: parseFloat(slope.toFixed(1)),
      lat: points[i].lat,
      lng: points[i].lng,
      time: points[i].time,
    });
  }

  // Always include the last point
  const last = points.length - 1;
  const lastDistKm = parseFloat((dist[last] / 1000).toFixed(3));
  if (sampled.length === 0 || sampled[sampled.length - 1].distKm < lastDistKm) {
    sampled.push({
      distKm: lastDistKm,
      ele: Math.round(points[last].ele),
      slope: 0,
      lat: points[last].lat,
      lng: points[last].lng,
      time: points[last].time,
    });
  }

  return sampled;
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
        海拔：<span className="font-semibold text-[#1D2B1D]">{d.ele} m</span>
      </p>
      <p className="text-[#5D725B]">
        坡度：
        <span className="font-semibold text-[#1D2B1D]">
          {d.slope >= 0 ? "+" : ""}
          {d.slope} %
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
}

export interface ElevationChartProps {
  gpxData: string;
  /** Called with the lat/lng/time on the track corresponding to cursor position */
  onHoverPoint?: (point: HoverPoint | null) => void;
  /** Compact mode for overlay on map */
  overlay?: boolean;
  /** Smaller layout for touch devices */
  mobileCompact?: boolean;
  /** Special compact style for mobile info sheet */
  compactMode?: "default" | "sheet";
  /** Vertical exaggeration for the elevation axis. 1 = default */
  verticalScale?: number;
}

export default function ElevationChart({
  gpxData,
  onHoverPoint,
  overlay = false,
  mobileCompact = false,
  compactMode = "default",
  verticalScale = 1,
}: ElevationChartProps) {
  const chartData = useMemo(() => {
    const points = parsePoints(gpxData);
    return buildChartData(points, 500);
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
  const baseRange = Math.max(maxEle - minEle, 20);
  const padding = Math.max(20, Math.round(baseRange * 0.08));
  const centerEle = (minEle + maxEle) / 2;
  const halfRange = (baseRange / 2 + padding) / Math.max(verticalScale, 0.5);
  const yMin = Math.floor((centerEle - halfRange) / 50) * 50;
  const yMax = Math.ceil((centerEle + halfRange) / 50) * 50;

  const compactOverlay = overlay && mobileCompact;
  const sheetCompact = !overlay && mobileCompact && compactMode === "sheet";
  const svgHeight = sheetCompact ? 180 : compactOverlay ? 128 : overlay ? 192 : 280;
  const xAxisHeight = sheetCompact ? 24 : compactOverlay ? 20 : overlay ? 26 : 36;
  const brushHeight = sheetCompact ? 0 : compactOverlay ? 0 : overlay ? 22 : 28;
  const chartMargin = overlay
    ? compactOverlay
      ? { top: 4, right: 4, left: 0, bottom: 0 }
      : { top: 4, right: 10, left: 2, bottom: 0 }
    : sheetCompact
      ? { top: 10, right: 10, left: 4, bottom: 0 }
      : { top: 10, right: 16, left: 8, bottom: 0 };

  return (
    <div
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
              onHoverPoint({ lat: raw.lat, lng: raw.lng, time: raw.time });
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

          {!compactOverlay && !sheetCompact && (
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
    </div>
  );
}
