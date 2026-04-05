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
  const [canyonMode, setCanyonMode] = useState<"" | "select" | "create">("");
  const [entryLat, setEntryLat] = useState<string>("");
  const [entryLng, setEntryLng] = useState<string>("");
  const [exitLat, setExitLat] = useState<string>("");
  const [exitLng, setExitLng] = useState<string>("");
  const [totalDropM, setTotalDropM] = useState<string>("");
  const [distanceKm, setDistanceKm] = useState<string>("");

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
      setGpxError(null);
      return;
    }

    setFileName(file.name);
    const text = await file.text();
    const result = parseAndValidateGpx(text);

    if (result.error) {
      setGpxText("");
      setPreview(null);
      setGpxError(result.error);
      return;
    }

    if (!result.trip_date) {
      setGpxText("");
      setPreview(null);
      setGpxError("此 GPX 無時間戳記，無法判斷探訪日期，不符合上傳資格");
      return;
    }

    setGpxText(text);
    setPreview(result);
    setEntryLat(result.entryLat?.toString() ?? "");
    setEntryLng(result.entryLng?.toString() ?? "");
    setExitLat(result.exitLat?.toString() ?? "");
    setExitLng(result.exitLng?.toString() ?? "");
    setTotalDropM(result.totalDropM?.toString() ?? "");
    setDistanceKm(result.metrics.distanceKm.toFixed(2));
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

          {/* ---------- Ratings & related fields ---------- */}
          <div className="space-y-2">
            <p className="text-sm font-semibold text-[#1F331F]">路線統計</p>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1">
                <label htmlFor="distance_km" className="text-sm font-medium text-[#1F331F]">
                  總距離（km）
                </label>
                <input
                  id="distance_km"
                  name="distance_km"
                  type="number"
                  min={0}
                  step="0.01"
                  value={distanceKm}
                  onChange={(e) => setDistanceKm(e.target.value)}
                  className={inputCls}
                />
              </div>
              <div className="space-y-1">
                <label htmlFor="total_drop_m" className="text-sm font-medium text-[#1F331F]">
                  總落差（m）
                </label>
                <input
                  id="total_drop_m"
                  name="total_drop_m"
                  type="number"
                  step="1"
                  value={totalDropM}
                  onChange={(e) => setTotalDropM(e.target.value)}
                  className={inputCls}
                />
              </div>
            </div>
          </div>

          <div className="space-y-2">
            <p className="text-sm font-semibold text-[#1F331F]">位置座標</p>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1">
                <label className="text-sm font-medium text-[#1F331F]">入溪點緯度</label>
                <input
                  name="entry_lat"
                  type="number"
                  step="any"
                  value={entryLat}
                  onChange={(e) => setEntryLat(e.target.value)}
                  className={inputCls}
                />
              </div>
              <div className="space-y-1">
                <label className="text-sm font-medium text-[#1F331F]">入溪點經度</label>
                <input
                  name="entry_lng"
                  type="number"
                  step="any"
                  value={entryLng}
                  onChange={(e) => setEntryLng(e.target.value)}
                  className={inputCls}
                />
              </div>
              <div className="space-y-1">
                <label className="text-sm font-medium text-[#1F331F]">出溪點緯度</label>
                <input
                  name="exit_lat"
                  type="number"
                  step="any"
                  value={exitLat}
                  onChange={(e) => setExitLat(e.target.value)}
                  className={inputCls}
                />
              </div>
              <div className="space-y-1">
                <label className="text-sm font-medium text-[#1F331F]">出溪點經度</label>
                <input
                  name="exit_lng"
                  type="number"
                  step="any"
                  value={exitLng}
                  onChange={(e) => setExitLng(e.target.value)}
                  className={inputCls}
                />
              </div>
              <div className="space-y-1">
                <label className="text-sm font-medium text-[#1F331F]">停車場緯度</label>
                <input name="parking_lat" type="number" step="any" className={inputCls} />
              </div>
              <div className="space-y-1">
                <label className="text-sm font-medium text-[#1F331F]">停車場經度</label>
                <input name="parking_lng" type="number" step="any" className={inputCls} />
              </div>
            </div>
          </div>

          <div className="space-y-2">
            <p className="text-sm font-semibold text-[#1F331F]">
              時間（分鐘）<span className="ml-1 text-xs font-normal text-[#9DB69A]">V1.2.2.0 將自動計算</span>
            </p>
            <div className="grid grid-cols-3 gap-4">
              <div className="space-y-1">
                <label htmlFor="approach_time_min" className="text-sm font-medium text-[#1F331F]">
                  接近
                </label>
                <input id="approach_time_min" name="approach_time_min" type="number" min={0} className={inputCls} />
              </div>
              <div className="space-y-1">
                <label htmlFor="tour_time_min" className="text-sm font-medium text-[#1F331F]">
                  溯行
                </label>
                <input id="tour_time_min" name="tour_time_min" type="number" min={0} className={inputCls} />
              </div>
              <div className="space-y-1">
                <label htmlFor="return_time_min" className="text-sm font-medium text-[#1F331F]">
                  回程
                </label>
                <input id="return_time_min" name="return_time_min" type="number" min={0} className={inputCls} />
              </div>
            </div>
          </div>

          {/* ---------- Shuttle & notes ---------- */}
          <div className="space-y-2">
            <label htmlFor="rating" className="text-sm font-medium text-[#1F331F]">
              推薦指數（1–5）
            </label>
            <input id="rating" name="rating" type="number" min={1} max={5} className={inputCls} />
          </div>
          <div className="space-y-2">
            <label htmlFor="shuttle_info" className="text-sm font-medium text-[#1F331F]">
              接駁資訊
            </label>
            <textarea
              id="shuttle_info"
              name="shuttle_info"
              rows={2}
              placeholder="接駁方式說明（留空表示無接駁）"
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

          {/* ---------- Rappel details ---------- */}
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <label htmlFor="raps_count" className="text-sm font-medium text-[#1F331F]">
                垂降次數
              </label>
              <input id="raps_count" name="raps_count" type="number" min={0} className={inputCls} />
            </div>
            <div className="space-y-2">
              <label htmlFor="longest_rappel_m" className="text-sm font-medium text-[#1F331F]">
                最長繩距（m）
              </label>
              <input
                id="longest_rappel_m"
                name="longest_rappel_m"
                type="number"
                min={0}
                step="0.1"
                className={inputCls}
              />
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
