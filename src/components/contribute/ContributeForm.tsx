"use client";

import { useActionState, useMemo, useState, type ChangeEvent } from "react";
import { useFormStatus } from "react-dom";
import DynamicSimplifiedTrackMap from "@/components/map/DynamicSimplifiedTrackMap";
import { submitTripReportAction } from "@/lib/contributions/actions";
import { initialContributionState } from "@/lib/contributions/types";
import { parseAndValidateGpx, type GpxIngestResult } from "@/lib/gpx/ingest";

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

function formatMetrics(metrics: GpxIngestResult["metrics"]) {
  return `距離 ${metrics.distanceKm.toFixed(1)} km · 爬升 ${Math.round(metrics.elevationGain)} m · 時間 ${Math.round(metrics.durationMin)} min`;
}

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
  const [gpxError, setGpxError] = useState<string | null>(null);
  const [preview, setPreview] = useState<GpxIngestResult | null>(null);
  const [tripDate, setTripDate] = useState("");
  const [canyonMode, setCanyonMode] = useState<"" | "select" | "create">("");

  const previewTrack = useMemo<[number, number][]>(() => {
    if (!preview) {
      return [];
    }

    return preview.simplifiedTrack.map((point) => [point.lat, point.lng]);
  }, [preview]);

  const handleFileChange = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) {
      setGpxText("");
      setFileName("");
      setPreview(null);
      setTripDate("");
      setGpxError(null);
      return;
    }

    setFileName(file.name);
    const text = await file.text();
    const result = parseAndValidateGpx(text);

    if (result.error) {
      setGpxText("");
      setPreview(null);
      setTripDate("");
      setGpxError(result.error);
      return;
    }

    setGpxText(text);
    setPreview(result);
    setTripDate(result.trip_date ?? "");
    setGpxError(null);
  };

  return (
    <form action={formAction} className="space-y-6">
      {/* ---------- GPX file ---------- */}
      <div className="space-y-4 rounded-[28px] border border-[#C9D8C5] bg-[#FAF8F3] p-5 shadow-[0_20px_60px_rgba(22,36,23,0.06)]">
        <div className="space-y-1">
          <p className="text-xs font-semibold tracking-[0.18em] uppercase text-[#587155]">
            Step 1
          </p>
          <label htmlFor="gpx_file" className="text-base font-semibold text-[#162417]">
            先上傳 GPX 軌跡檔
          </label>
          <p className="text-sm leading-6 text-[#587155]">
            成功解析後，系統會自動帶入日期、顯示路線預覽，再展開其餘投稿欄位。
          </p>
        </div>

        <input
          id="gpx_file"
          type="file"
          accept=".gpx"
          required
          disabled={Boolean(preview)}
          onChange={handleFileChange}
          className={`${inputCls} file:mr-3 file:rounded-full file:border-0 file:bg-[#162417] file:px-3 file:py-1 file:text-xs file:text-[#F6F4EE] disabled:cursor-not-allowed disabled:opacity-70`}
        />

        {fileName && (
          <p className="text-xs text-[#587155]">
            已選擇：{fileName}
            {preview ? "（已鎖定此檔案，請完成本次投稿）" : ""}
          </p>
        )}

        {gpxError && (
          <p
            role="alert"
            className="rounded-2xl border border-[#D2A9A1] bg-[#FFF3F1] px-4 py-3 text-sm text-[#7A2E1F]"
          >
            {gpxError}
          </p>
        )}

        {preview && previewTrack.length > 0 && (
          <div className="space-y-3 rounded-[24px] border border-[#D8E4D3] bg-white p-4">
            <div className="overflow-hidden rounded-[20px] border border-[#D8E4D3]">
              <DynamicSimplifiedTrackMap track={previewTrack} className="h-[200px] w-full" />
            </div>

            <div className="space-y-1">
              <p className="text-xs font-semibold tracking-[0.16em] uppercase text-[#587155]">
                Metrics Summary
              </p>
              <p className="text-sm font-medium text-[#1F331F]">{formatMetrics(preview.metrics)}</p>
              <p className="text-xs text-[#587155]">
                {preview.trip_date
                  ? `已從 GPX time tag 自動帶入探訪日期：${preview.trip_date}`
                  : "GPX 沒有 time tag，請手動填寫探訪日期。"}
              </p>
            </div>
          </div>
        )}

        <textarea name="gpx_text" hidden value={gpxText} readOnly />
      </div>

      {preview && (
        <>
          {/* ---------- Canyon mode selector ---------- */}
          <div className="space-y-2">
            <label htmlFor="canyon_mode" className="text-sm font-medium text-[#1F331F]">
              溪谷路線 *
            </label>
            <select
              id="canyon_mode"
              name="canyon_mode"
              required
              value={canyonMode}
              onChange={(e) => setCanyonMode(e.target.value as "" | "select" | "create")}
              className={inputCls}
            >
              <option value="">選擇方式…</option>
              <option value="select">選擇現有溪谷</option>
              <option value="create">建立新溪谷</option>
            </select>
          </div>

          {/* ---------- Select existing canyon ---------- */}
          {canyonMode === "select" && (
            <div className="space-y-2">
              <label htmlFor="canyon_id" className="text-sm font-medium text-[#1F331F]">
                現有溪谷 *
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
          )}

          {/* ---------- Create new canyon ---------- */}
          {canyonMode === "create" && (
            <div className="space-y-2">
              <label className="text-sm font-medium text-[#1F331F]">
                新溪谷資訊
              </label>
              <input
                name="new_canyon_name"
                required
                placeholder="溪谷名稱（例：鹿皮溪）"
                className={inputCls}
              />
              <input
                name="new_canyon_region"
                required
                placeholder="地區（例：宜蘭）"
                className={inputCls}
              />
            </div>
          )}

          {/* ---------- Trip date ---------- */}
          <div className="space-y-2">
            <label htmlFor="trip_date" className="text-sm font-medium text-[#1F331F]">
              探訪日期 *
            </label>
            <input
              id="trip_date"
              name="trip_date"
              type="date"
              required
              value={tripDate}
              onChange={(event) => setTripDate(event.target.value)}
              className={inputCls}
            />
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
        </>
      )}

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
