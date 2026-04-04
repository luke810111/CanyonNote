"use client";

import type { CanyonSummaryFacts } from "@/types/canyon";

interface Props {
  facts: CanyonSummaryFacts;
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
      {tooltip && (
        <span className="group relative mt-1 inline-flex w-fit cursor-help items-center sm:ml-1 sm:mt-0">
          <span className="inline-flex h-4 w-4 items-center justify-center rounded-full bg-[#D5DEC9] text-[10px] font-bold leading-none text-[#678264]">?</span>
          <span className="absolute bottom-full left-0 z-50 mb-2 hidden max-w-[min(14rem,calc(100vw-3rem))] rounded-md bg-[#1D2B1D] px-3 py-2 text-center text-xs text-[#F2F7EF] opacity-0 shadow-lg transition-opacity group-hover:opacity-100 sm:left-1/2 sm:block sm:w-56 sm:-translate-x-1/2">
            {tooltip}
          </span>
        </span>
      )}
    </div>
  );
}

export default function CanyonSummaryFacts({ facts }: Props) {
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

  return (
    <div className="min-w-0 rounded-xl border border-[#D5DEC9] bg-[#FFFEF8] p-4 text-sm select-text">
      <h3 className="mb-3 text-xs font-semibold uppercase tracking-wider text-[#9EB89B]">
        路線概覽
      </h3>
      <div className="divide-y divide-[#E6EDE0]">
        <FactRow label="難度" value={vatStr}
          tooltip="V=垂直/繩索, A=水域, T=時間承諾；依所有探訪紀錄統計出的代表值" />
        <FactRow label="垂降次數" value={rapsStr}
          tooltip="取所有探訪紀錄中的最大值，用於安全準備參考" />
        <FactRow label="最長繩距" value={rappelStr}
          tooltip="此數值取所有探訪紀錄中的最大值，用於安全準備參考" />
        <FactRow label="總落差" value={formatMeters(facts.avg_total_drop_m)}
          tooltip="以每筆紀錄的最高點 - 最低點計算後，再取所有 GPX 的平均值" />
        <FactRow label="總距離" value={formatKm(facts.avg_distance_km)}
          tooltip="整趟行程距離，取所有 GPX 的平均值" />
        <FactRow label="總時間" value={formatMin(facts.total_time_min)}
          tooltip="接近 + 溪內行程 + 回程的加總" />
        <FactRow label="接近" value={formatMin(facts.avg_approach_time_min)}
          tooltip="從停車場走到入溪點的平均時間，取所有 GPX 的平均值" />
        <FactRow label="溪內行程" value={formatMin(facts.avg_tour_time_min)}
          tooltip="在溪谷內移動的平均時間，取所有 GPX 的平均值" />
        <FactRow label="回程" value={formatMin(facts.avg_return_time_min)}
          tooltip="從出溪點回到停車場的平均時間，取所有 GPX 的平均值" />
      </div>
      {facts.rating_count > 0 && (
        <p className="mt-3 text-xs text-[#9EB89B]">
          基於 {facts.rating_count} 筆探訪紀錄平均
        </p>
      )}
    </div>
  );
}
