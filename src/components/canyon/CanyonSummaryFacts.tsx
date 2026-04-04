"use client";

import { useEffect, useRef, useState } from "react";

import type { CanyonSummaryFacts } from "@/types/canyon";

interface Props {
  facts: CanyonSummaryFacts;
  mobileGrid?: boolean;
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

function TooltipBadge({ tooltip, mobileGrid = false }: { tooltip: string; mobileGrid?: boolean }) {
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
    <span ref={containerRef} className={`group relative inline-flex w-fit cursor-help items-center ${mobileGrid ? "mt-0" : "mt-1 sm:ml-1 sm:mt-0"}`}>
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
        className={`absolute z-50 mb-2 rounded-md bg-[#1D2B1D] px-3 py-2 text-center text-xs text-[#F2F7EF] shadow-lg transition-opacity ${
          mobileGrid
            ? "bottom-full right-0 max-w-[min(15rem,calc(100vw-2rem))]"
            : "bottom-full left-0 max-w-[min(14rem,calc(100vw-3rem))] sm:left-1/2 sm:w-56 sm:-translate-x-1/2"
        } ${open ? "opacity-100" : "pointer-events-none opacity-0 group-hover:opacity-100"}`}
      >
        {tooltip}
      </span>
      {open && (
        <span className="fixed left-1/2 top-20 z-[9999] w-40 max-w-[calc(100vw-2rem)] -translate-x-1/2 rounded-md bg-[#1D2B1D] px-3 py-4 text-center text-xs leading-relaxed text-[#F2F7EF] shadow-2xl">
          {tooltip}
        </span>
      )}
    </span>
  );
}

function FactRow({
  label,
  value,
  tooltip,
}: {
  label: string;
  value: string;
  tooltip?: string;
}) {
  return (
    <div className="flex flex-col gap-1 border-b border-[#E6EDE0] py-2 text-sm last:border-0 sm:flex-row sm:items-baseline sm:gap-2 sm:py-1">
      <span className="font-medium text-[#678264] sm:w-36 sm:shrink-0">{label}</span>
      <span className="min-w-0 text-[#1D2B1D]">{value}</span>
      {tooltip && <TooltipBadge tooltip={tooltip} />}
    </div>
  );
}

function FactCard({ label, value, tooltip }: { label: string; value: string; tooltip?: string }) {
  return (
    <div className="rounded-lg border border-[#E6EDE0] bg-white px-3 py-3">
      <div className="flex items-start justify-between gap-2">
        <span className="text-[11px] font-medium leading-tight text-[#678264]">{label}</span>
        {tooltip && <TooltipBadge tooltip={tooltip} mobileGrid />}
      </div>
      <p className="mt-2 text-sm font-medium leading-snug text-[#1D2B1D]">{value}</p>
    </div>
  );
}

export default function CanyonSummaryFacts({ facts, mobileGrid = false }: Props) {
  // V-A-T string
  const vatParts = [
    facts.avg_v_rating != null ? `V${facts.avg_v_rating}` : null,
    facts.avg_a_rating != null ? `A${facts.avg_a_rating}` : null,
    facts.mode_t_rating != null ? `T${facts.mode_t_rating}` : null,
  ].filter(Boolean);
  const vatStr = vatParts.length > 0 ? vatParts.join(" ") : "—";

  const rapsStr = facts.max_raps_count !== null
    ? `${facts.max_raps_count} 個垂降`
    : "—";

  const rappelStr = facts.max_longest_rappel_m !== null
    ? `${facts.max_longest_rappel_m} m`
    : "—";

  const factItems = [
    {
      label: "難度",
      value: vatStr,
      tooltip: "V=垂直/繩索, A=水域, T=時間承諾；依所有探訪紀錄統計出的代表值",
    },
    {
      label: "垂降次數",
      value: rapsStr,
      tooltip: "取所有探訪紀錄中的最大值，用於安全準備參考",
    },
    {
      label: "最長繩距",
      value: rappelStr,
      tooltip: "此數值取所有探訪紀錄中的最大值，用於安全準備參考",
    },
    {
      label: "總落差",
      value: formatMeters(facts.avg_total_drop_m),
      tooltip: "以每筆紀錄的最高點 - 最低點計算後，再取所有 GPX 的平均值",
    },
    {
      label: "總距離",
      value: formatKm(facts.avg_distance_km),
      tooltip: "整趟行程距離，取所有 GPX 的平均值",
    },
    {
      label: "總時間",
      value: formatMin(facts.total_time_min),
      tooltip: "接近 + 溪內行程 + 回程的加總",
    },
    {
      label: "接近",
      value: formatMin(facts.avg_approach_time_min),
      tooltip: "從停車場走到入溪點的平均時間，取所有 GPX 的平均值",
    },
    {
      label: "溪內行程",
      value: formatMin(facts.avg_tour_time_min),
      tooltip: "在溪谷內移動的平均時間，取所有 GPX 的平均值",
    },
    {
      label: "回程",
      value: formatMin(facts.avg_return_time_min),
      tooltip: "從出溪點回到停車場的平均時間，取所有 GPX 的平均值",
    },
  ];

  return (
    <div className="min-w-0 rounded-xl border border-[#D5DEC9] bg-[#FFFEF8] p-4 text-sm select-text">
      <h3 className="mb-3 text-xs font-semibold uppercase tracking-wider text-[#9EB89B]">
        路線概覽
      </h3>
      {mobileGrid ? (
        <div className="grid grid-cols-3 gap-2">
          {factItems.map((item) => (
            <FactCard key={item.label} label={item.label} value={item.value} tooltip={item.tooltip} />
          ))}
        </div>
      ) : (
        <div className="divide-y divide-[#E6EDE0]">
          {factItems.map((item) => (
            <FactRow key={item.label} label={item.label} value={item.value} tooltip={item.tooltip} />
          ))}
        </div>
      )}
      {facts.rating_count > 0 && (
        <p className="mt-3 text-xs text-[#9EB89B]">
          基於 {facts.rating_count} 筆探訪紀錄平均
        </p>
      )}
    </div>
  );
}
