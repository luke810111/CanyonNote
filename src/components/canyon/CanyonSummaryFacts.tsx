"use client";

import { useEffect, useRef, useState } from "react";

import { tripSummary, type SummaryTrip } from "@/lib/trips/summary";
import { activityLabel } from "@/lib/trips/activity";

interface Props {
  trip: SummaryTrip;
}

function formatMin(min: number | null): string {
  if (min === null) return "—";
  if (min < 60) return `${min} 分`;
  const h = Math.floor(min / 60);
  const m = Math.round(min % 60);
  return m === 0 ? `${h} 小時` : `${h} 小時 ${m} 分`;
}

function formatKm(km: number | null): string {
  if (km === null) return "—";
  return `${km} km`;
}

function formatMeters(m: number | null): string {
  if (m === null) return "—";
  return `${m} m`;
}

function TooltipBadge({ tooltip }: { tooltip: string }) {
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLSpanElement | null>(null);

  useEffect(() => {
    if (!open) return;

    const handlePointerDown = (event: PointerEvent) => {
      if (!containerRef.current?.contains(event.target as Node)) {
        setOpen(false);
      }
    };

    window.addEventListener("pointerdown", handlePointerDown);
    return () => {
      window.removeEventListener("pointerdown", handlePointerDown);
    };
  }, [open]);

  return (
    <span ref={containerRef} className="group relative inline-flex w-fit cursor-help items-center">
      <button
        type="button"
        onClick={() => setOpen((value) => !value)}
        className="inline-flex h-4 w-4 items-center justify-center rounded-full bg-[#D5DEC9] text-[10px] font-bold leading-none text-[#678264]"
        aria-label="顯示說明"
        aria-expanded={open}
      >
        ?
      </button>
      <span
        className={`absolute left-full top-1/2 z-[9999] ml-2 w-40 max-w-[calc(100vw-5rem)] -translate-y-1/2 rounded-md bg-[#1D2B1D] px-3 py-2 text-center text-xs leading-relaxed text-[#F2F7EF] shadow-lg transition-opacity ${
          open ? "opacity-100" : "pointer-events-none opacity-0"
        }`}
      >
        {tooltip}
      </span>
    </span>
  );
}

function FactCard({ label, value, tooltip }: { label: string; value: string; tooltip?: string }) {
  return (
    <div className="rounded-lg border border-[#E6EDE0] bg-white px-3 py-3">
      <div className="flex items-start justify-between gap-2">
        <span className="text-[11px] font-medium leading-tight text-[#678264]">{label}</span>
        {tooltip && <TooltipBadge tooltip={tooltip} />}
      </div>
      <p className="mt-2 text-sm font-medium leading-snug text-[#1D2B1D]">{value}</p>
    </div>
  );
}

export default function CanyonSummaryFacts({ trip }: Props) {
  const summary = tripSummary(trip);
  const rapsStr = trip.raps_count !== null
    ? `${trip.raps_count} 個垂降`
    : "—";

  const rappelStr = trip.longest_rappel_m !== null
    ? `${trip.longest_rappel_m} m`
    : "—";

  const factItems = [
    {
      label: "難度",
      value: summary.difficulty,
      tooltip: "僅呈現本次溪降紀錄的填寫值。V=垂直／繩索、A=水域、I–VI=承諾度／時間（含撤離條件）；不換算成溯溪評級，也不代表即時溪況或安全保證。",
    },
    {
      label: "垂降次數",
      value: rapsStr,
      tooltip: "本次紀錄填寫的垂降次數，不由 GPX 航點數推算",
    },
    {
      label: "最長繩距",
      value: rappelStr,
      tooltip: "本次紀錄填寫值，不代表完整裝備需求，須另核對路段與現況",
    },
    {
      label: "高低差",
      value: formatMeters(summary.elevationRange),
      tooltip: "本次 GPX 最高點減最低點，不等於累計爬升或下降",
    },
    {
      label: "總距離",
      value: formatKm(trip.distance_km),
      tooltip: "本次紀錄的整趟行程距離",
    },
    {
      label: "總時間",
      value: formatMin(summary.totalTime),
      tooltip: "接近 + 溪內行程 + 回程的加總",
    },
    {
      label: "接近",
      value: formatMin(trip.approach_time_min),
      tooltip: "本次紀錄從停車場到入溪點的時間",
    },
    {
      label: "溪谷行進",
      value: formatMin(trip.tour_time_min),
      tooltip: "本次紀錄在溪谷內移動的時間",
    },
    {
      label: "回程",
      value: formatMin(trip.return_time_min),
      tooltip: "本次紀錄從出溪點回到停車場的時間",
    },
    { label: "累計爬升", value: formatMeters(trip.elevation_gain) },
    { label: "累計下降", value: formatMeters(trip.elevation_loss) },
  ];

  return (
    <div data-testid="trip-summary" data-trip-id={trip.id} className="min-w-0 rounded-xl border border-[#D5DEC9] bg-[#FFFEF8] p-4 text-sm select-text">
      <h3 className="mb-3 text-xs font-semibold uppercase tracking-wider text-[#9EB89B]">
        目前紀錄：{trip.trip_date} · {activityLabel(trip.activity_type)}
      </h3>
      <div className="grid grid-cols-3 gap-2">
        {factItems.map((item) => (
          <FactCard key={item.label} label={item.label} value={item.value} tooltip={item.tooltip} />
        ))}
      </div>
      <p className="mt-3 text-xs text-[#9EB89B]">僅顯示本次紀錄，不與其他走法平均；歷史紀錄不代表即時溪況。</p>
    </div>
  );
}
