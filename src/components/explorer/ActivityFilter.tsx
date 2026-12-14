"use client";

import { ACTIVITY_LABELS, ACTIVITY_TYPES, type ActivityFilter as Filter } from "@/lib/trips/activity";

export default function ActivityFilter({ value, onChange }: {
  value: Filter;
  onChange: (value: Filter) => void;
}) {
  return (
    <select
      aria-label="活動類型篩選"
      value={value}
      onChange={(event) => onChange(event.target.value as Filter)}
      className="min-w-0 shrink-0 rounded-full border border-[#9DB69A] bg-[#162417] px-2 py-1.5 text-xs text-white"
    >
      <option value="all">全部活動</option>
      {ACTIVITY_TYPES.map((type) => <option key={type} value={type}>{ACTIVITY_LABELS[type]}</option>)}
    </select>
  );
}
