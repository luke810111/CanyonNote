"use client";

import { useActionState, useState, type ChangeEvent } from "react";
import { useFormStatus } from "react-dom";
import { submitTripReportAction } from "@/lib/contributions/actions";
import { initialContributionState } from "@/lib/contributions/types";

/* ------------------------------------------------------------------ */
/*  Types                                                              */
/* ------------------------------------------------------------------ */

interface ContributeFormProps {
  canyons: Array<{ id: string; slug: string; name: string }>;
}

/* ------------------------------------------------------------------ */
/*  Constants                                                          */
/* ------------------------------------------------------------------ */

const WATER_LEVELS = [
  { value: "", label: "不選擇" },
  { value: "dry", label: "乾 (Dry)" },
  { value: "low", label: "低水位 (Low)" },
  { value: "normal", label: "正常 (Normal)" },
  { value: "high", label: "高水位 (High)" },
  { value: "crazy", label: "暴漲 (Crazy)" },
];

const T_RATINGS = [
  { value: "", label: "不選擇" },
  { value: "I", label: "I" },
  { value: "II", label: "II" },
  { value: "III", label: "III" },
  { value: "IV", label: "IV" },
  { value: "V", label: "V" },
  { value: "VI", label: "VI" },
];

/* ------------------------------------------------------------------ */
/*  Sub-components                                                     */
/* ------------------------------------------------------------------ */

function SubmitButton() {
  const { pending } = useFormStatus();

  return (
    <button
      type="submit"
      disabled={pending}
      className="w-full rounded-full bg-[#162417] px-4 py-3 text-sm font-semibold text-[#F6F4EE] transition hover:bg-[#223522] disabled:cursor-not-allowed disabled:opacity-70"
    >
      {pending ? "送出中…" : "送出投稿"}
    </button>
  );
}

/* ------------------------------------------------------------------ */
/*  Shared input class                                                 */
/* ------------------------------------------------------------------ */

const inputCls =
  "w-full rounded-2xl border border-[#9DB69A] bg-white px-4 py-3 text-[#1F331F] outline-none transition focus:border-[#162417]";

/* ------------------------------------------------------------------ */
/*  Main form                                                          */
/* ------------------------------------------------------------------ */

export default function ContributeForm({ canyons }: ContributeFormProps) {
  const [state, formAction] = useActionState(
    submitTripReportAction,
    initialContributionState,
  );
  const [gpxText, setGpxText] = useState("");
  const [fileName, setFileName] = useState("");

  const handleFileChange = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) {
      setGpxText("");
      setFileName("");
      return;
    }
    setFileName(file.name);
    const text = await file.text();
    setGpxText(text);
  };

  return (
    <form action={formAction} className="space-y-6">
      {/* ---------- Canyon select ---------- */}
      <div className="space-y-2">
        <label htmlFor="canyon_id" className="text-sm font-medium text-[#1F331F]">
          溪谷路線 *
        </label>
        <select id="canyon_id" name="canyon_id" required className={inputCls}>
          <option value="">選擇溪谷…</option>
          {canyons.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </select>
      </div>

      {/* ---------- Trip date ---------- */}
      <div className="space-y-2">
        <label htmlFor="trip_date" className="text-sm font-medium text-[#1F331F]">
          探訪日期 *
        </label>
        <input id="trip_date" name="trip_date" type="date" required className={inputCls} />
      </div>

      {/* ---------- GPX file ---------- */}
      <div className="space-y-2">
        <label htmlFor="gpx_file" className="text-sm font-medium text-[#1F331F]">
          GPX 軌跡檔 *
        </label>
        <input
          id="gpx_file"
          type="file"
          accept=".gpx"
          required
          onChange={handleFileChange}
          className={`${inputCls} file:mr-3 file:rounded-full file:border-0 file:bg-[#162417] file:px-3 file:py-1 file:text-xs file:text-[#F6F4EE]`}
        />
        {fileName && <p className="text-xs text-[#587155]">已選擇：{fileName}</p>}
        <textarea name="gpx_text" hidden value={gpxText} readOnly />
      </div>

      {/* ---------- Notes ---------- */}
      <div className="space-y-2">
        <label htmlFor="notes" className="text-sm font-medium text-[#1F331F]">
          備註
        </label>
        <textarea
          id="notes"
          name="notes"
          rows={4}
          placeholder="溪況說明、特別注意事項…"
          className={inputCls}
        />
      </div>

      {/* ---------- Water level ---------- */}
      <div className="space-y-2">
        <label htmlFor="water_level" className="text-sm font-medium text-[#1F331F]">
          水量
        </label>
        <select id="water_level" name="water_level" className={inputCls}>
          {WATER_LEVELS.map((wl) => (
            <option key={wl.value} value={wl.value}>
              {wl.label}
            </option>
          ))}
        </select>
      </div>

      {/* ---------- Ratings ---------- */}
      <div className="grid grid-cols-3 gap-4">
        <div className="space-y-2">
          <label htmlFor="v_rating" className="text-sm font-medium text-[#1F331F]">
            V 等級 (1-7)
          </label>
          <input
            id="v_rating"
            name="v_rating"
            type="number"
            min={1}
            max={7}
            className={inputCls}
          />
        </div>

        <div className="space-y-2">
          <label htmlFor="a_rating" className="text-sm font-medium text-[#1F331F]">
            A 等級 (1-7)
          </label>
          <input
            id="a_rating"
            name="a_rating"
            type="number"
            min={1}
            max={7}
            className={inputCls}
          />
        </div>

        <div className="space-y-2">
          <label htmlFor="t_rating" className="text-sm font-medium text-[#1F331F]">
            T 等級
          </label>
          <select id="t_rating" name="t_rating" className={inputCls}>
            {T_RATINGS.map((tr) => (
              <option key={tr.value} value={tr.value}>
                {tr.label}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* ---------- Error ---------- */}
      {state.error && (
        <p
          role="alert"
          className="rounded-2xl border border-[#D2A9A1] bg-[#FFF3F1] px-4 py-3 text-sm text-[#7A2E1F]"
        >
          {state.error}
        </p>
      )}

      <SubmitButton />
    </form>
  );
}
