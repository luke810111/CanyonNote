"use client";

import { useActionState, useMemo, useState, type ChangeEvent } from "react";
import { useFormStatus } from "react-dom";
import DynamicSimplifiedTrackMap from "@/components/map/DynamicSimplifiedTrackMap";
import DynamicDraggableMarkersMap from "@/components/map/DynamicDraggableMarkersMap";
import { submitTripReportAction, updateTripReportAction } from "@/lib/contributions/actions";
import { initialContributionState } from "@/lib/contributions/types";
import { parseAndValidateGpx, type GpxIngestResult } from "@/lib/gpx/ingest";
import type { TrackPoint } from "@/lib/gpx";
import type { TripReportEditData } from "@/lib/data/trips";

/* ------------------------------------------------------------------ */
/*  Types                                                              */
/* ------------------------------------------------------------------ */

interface ContributeFormProps {
  canyons: Array<{ id: string; slug: string; name: string }>;
  mode?: "create" | "edit";
  initialData?: TripReportEditData;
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

function SubmitButton({ mode = "create" }: { mode?: "create" | "edit" }) {
  const { pending } = useFormStatus();

  return (
    <button
      type="submit"
      disabled={pending}
      className="w-full rounded-full bg-[#162417] px-4 py-3 text-sm font-semibold text-[#F6F4EE] transition hover:bg-[#223522] disabled:cursor-not-allowed disabled:opacity-70"
    >
      {pending ? "送出中…" : mode === "edit" ? "儲存修改" : "送出投稿"}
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

/** Parse simplified_track from gpx_data JSON string */
function parseSimplifiedTrack(gpxData: string): [number, number][] {
  try {
    const data = JSON.parse(gpxData);
    if (Array.isArray(data) && data.length > 0) {
      const first = data[0];
      if (Array.isArray(first)) {
        return data as [number, number][];
      }
      if (typeof first === "object" && first !== null && "lat" in first && "lng" in first) {
        return data.map((p: { lat: number; lng: number }) => [p.lat, p.lng] as [number, number]);
      }
    }
    return [];
  } catch {
    return [];
  }
}

/** Parse gpx_data to TrackPoint[] for draggable map */
function parseGpxToTrackPoints(gpxData: string | null): TrackPoint[] {
  if (!gpxData) return [];
  const track = parseSimplifiedTrack(gpxData);
  return track.map(([lat, lng]) => ({ lat, lng, ele: 0, time: null }));
}

/* ------------------------------------------------------------------ */
/*  Main form                                                          */
/* ------------------------------------------------------------------ */

export default function ContributeForm({
  canyons,
  mode = "create",
  initialData,
}: ContributeFormProps) {
  const action = mode === "edit" ? updateTripReportAction : submitTripReportAction;
  const [state, formAction] = useActionState(action, initialContributionState);
  
  const [canyonMode, setCanyonMode] = useState<"" | "select" | "create">("select");
  const [totalDropM, setTotalDropM] = useState<string>(
    initialData?.total_drop_m?.toString() ?? ""
  );
  const [distanceKm, setDistanceKm] = useState<string>(
    initialData?.distance_km?.toString() ?? ""
  );

  // Edit mode - use initialData coordinates
  const [entryPosition, setEntryPosition] = useState<{ lat: number; lng: number } | null>(
    initialData?.entry_lat && initialData?.entry_lng
      ? { lat: initialData.entry_lat, lng: initialData.entry_lng }
      : null
  );
  const [exitPosition, setExitPosition] = useState<{ lat: number; lng: number } | null>(
    initialData?.exit_lat && initialData?.exit_lng
      ? { lat: initialData.exit_lat, lng: initialData.exit_lng }
      : null
  );
  // GPX state for edit mode (always start empty; user uploads new GPX to replace)
  const [gpxText, setGpxText] = useState("");
  const [fileName, setFileName] = useState("");
  const [gpxError, setGpxError] = useState<string | null>(null);
  const [preview, setPreview] = useState<GpxIngestResult | null>(null);
  const [replaceGpx, setReplaceGpx] = useState(false); // edit mode: show "更換" UI
  // ... existing states
  // Parking position state - can be set via map
  const [parkingPosition, setParkingPosition] = useState<{ lat: number; lng: number } | null>(
    initialData?.parking_lat && initialData?.parking_lng
      ? { lat: initialData.parking_lat, lng: initialData.parking_lng }
      : null
  );
  // Show parking marker on map toggle
  const [showParkingMarker, setShowParkingMarker] = useState(false);
  const [approachTimeMin, setApproachTimeMin] = useState<string>(
    initialData?.approach_time_min?.toString() ?? ""
  );
  const [tourTimeMin, setTourTimeMin] = useState<string>(
    initialData?.tour_time_min?.toString() ?? ""
  );
  const [returnTimeMin, setReturnTimeMin] = useState<string>(
    initialData?.return_time_min?.toString() ?? ""
  );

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
    setTotalDropM(result.totalDropM?.toString() ?? "");
    setDistanceKm(result.metrics.distanceKm.toFixed(2));
    setGpxError(null);

    // Initialize draggable marker positions (V1.2.2.0)
    if (result.entryLat && result.entryLng) {
      setEntryPosition({ lat: result.entryLat, lng: result.entryLng });
    }
    if (result.exitLat && result.exitLng) {
      setExitPosition({ lat: result.exitLat, lng: result.exitLng });
    }

    // Auto-calculate times based on GPX timestamps (V1.2.2.0)
    calculateTimes(result.trackPoints, result.entryLat!, result.entryLng!, result.exitLat!, result.exitLng!);
  };

  // Calculate approach/tour/return times based on track timestamps (V1.2.2.0)
  const calculateTimes = (
    trackPoints: TrackPoint[],
    entryLatVal: number,
    entryLngVal: number,
    exitLatVal: number,
    exitLngVal: number,
  ) => {
    if (trackPoints.length === 0) return;

    const hasTimestamps = trackPoints.some((p) => p.time !== null);

    if (!hasTimestamps) {
      // No timestamps - leave empty for manual input
      setApproachTimeMin("");
      setTourTimeMin("");
      setReturnTimeMin("");
      return;
    }

    // Find entry and exit indices in trackPoints
    const findNearestIndex = (lat: number, lng: number) => {
      let nearestIndex = 0;
      let nearestDist = Infinity;
      for (let i = 0; i < trackPoints.length; i++) {
        const dist = Math.sqrt(
          Math.pow(trackPoints[i].lat - lat, 2) + Math.pow(trackPoints[i].lng - lng, 2),
        );
        if (dist < nearestDist) {
          nearestDist = dist;
          nearestIndex = i;
        }
      }
      return nearestIndex;
    };

    const entryIndex = findNearestIndex(entryLatVal, entryLngVal);
    const exitIndex = findNearestIndex(exitLatVal, exitLngVal);

    // Get timestamps
    const startTime = trackPoints[0].time;
    const entryTime = trackPoints[entryIndex].time;
    const exitTime = trackPoints[exitIndex].time;
    const endTime = trackPoints[trackPoints.length - 1].time;

    if (startTime && entryTime) {
      const approach = Math.round((entryTime.getTime() - startTime.getTime()) / 60000);
      setApproachTimeMin(approach > 0 ? approach.toString() : "");
    }
    if (entryTime && exitTime) {
      const tour = Math.round((exitTime.getTime() - entryTime.getTime()) / 60000);
      setTourTimeMin(tour > 0 ? tour.toString() : "");
    }
    if (exitTime && endTime) {
      const returnTime = Math.round((endTime.getTime() - exitTime.getTime()) / 60000);
      setReturnTimeMin(returnTime > 0 ? returnTime.toString() : "");
    }
  };

  // Handle position change from draggable markers (V1.2.2.0)
  const handlePositionChange = (
    entry: { lat: number; lng: number },
    exit: { lat: number; lng: number },
    parking?: { lat: number; lng: number } | null
  ) => {
    setEntryPosition(entry);
    setExitPosition(exit);
    if (parking) {
      setParkingPosition(parking);
    }

    // Recalculate times
    if (preview) {
      calculateTimes(preview.trackPoints, entry.lat, entry.lng, exit.lat, exit.lng);
    }

    // Recalculate total drop
    if (preview) {
      const entryPoint = preview.trackPoints.find(
        (p) => Math.abs(p.lat - entry.lat) < 0.0001 && Math.abs(p.lng - entry.lng) < 0.0001,
      );
      const exitPoint = preview.trackPoints.find(
        (p) => Math.abs(p.lat - exit.lat) < 0.0001 && Math.abs(p.lng - exit.lng) < 0.0001,
      );
      if (entryPoint && exitPoint && entryPoint.ele && exitPoint.ele) {
        const drop = Math.round(entryPoint.ele - exitPoint.ele);
        setTotalDropM(drop.toString());
      }
    }
  };

  // Handle parking marker position change
  const handleParkingPositionChange = (position: { lat: number; lng: number }) => {
    setParkingPosition(position);
  };

  // Initialize parking position near exit when enabling marker
  const enableParkingMarker = () => {
    if (!exitPosition) return;
    // Offset parking position ~50m east of exit (approximate)
    const offset = 0.0005; // ~50m
    setParkingPosition({
      lat: exitPosition.lat,
      lng: exitPosition.lng + offset,
    });
    setShowParkingMarker(true);
  };

  return (
    <form action={formAction} className="space-y-6">
      {/* ---------- GPX file (create mode only) ---------- */}
      {mode !== "edit" && (
        <div className="space-y-4 rounded-[28px] border border-[#C9D8C5] bg-[#FAF8F3] p-5 shadow-[0_20px_60px_rgba(22,36,23,0.06)]">
          <div className="space-y-1">
            <label htmlFor="gpx_file" className="text-base font-semibold text-[#162417]">
              上傳 GPX 軌跡檔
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
      )}

      {/* Edit mode: show pre-filled form with optional GPX replacement */}
      {mode === "edit" && initialData ? (
        <>
          {/* Canyon (read-only in edit mode) */}
          <div className="space-y-2">
            <p className="text-sm font-semibold text-[#1F331F]">溪谷路線</p>
            <p className="text-base text-[#162417]">{initialData.canyon_name}</p>
            <input name="canyon_id" type="hidden" value={initialData.canyon_id} />
          </div>

          {/* GPX section for edit mode - only show when replacing */}
          {replaceGpx ? (
            <div className="space-y-4 rounded-[28px] border border-[#C9D8C5] bg-[#FAF8F3] p-5 shadow-[0_20px_60px_rgba(22,36,23,0.06)]">
              <div className="space-y-1">
                <p className="text-xs font-semibold tracking-[0.18em] uppercase text-[#587155]">
                  更換 GPX 軌跡
                </p>
                <label htmlFor="gpx_file" className="text-base font-semibold text-[#162417]">
                  上傳新的 GPX 軌跡檔
                </label>
                <p className="text-sm leading-6 text-[#587155]">
                  成功解析後，系統會自動更新日期與路線統計。
                </p>
              </div>

              <input
                id="gpx_file"
                type="file"
                accept=".gpx"
                required
                onChange={handleFileChange}
                className={`${inputCls} file:mr-3 file:rounded-full file:border-0 file:bg-[#162417] file:px-3 file:py-1 file:text-xs file:text-[#F6F4EE]`}
              />

              {fileName && (
                <p className="text-xs text-[#587155]">已選擇：{fileName}</p>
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
          ) : (
            <div className="space-y-2">
              <p className="text-sm font-semibold text-[#1F331F]">GPX 軌跡</p>
              {initialData.gpx_data ? (
                <div className="space-y-3">
                  <div className="overflow-hidden rounded-[20px] border border-[#D8E4D3]">
                    <DynamicSimplifiedTrackMap
                      track={initialData.gpx_data ? parseSimplifiedTrack(initialData.gpx_data) : []}
                      className="h-[200px] w-full"
                    />
                  </div>
                  <button
                    type="button"
                    onClick={() => setReplaceGpx(true)}
                    className="rounded-full border border-[#9DB69A] px-4 py-2 text-sm font-medium text-[#162417] transition hover:bg-[#EEF4EA]"
                  >
                    更換 GPX
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => setReplaceGpx(true)}
                  className="rounded-full border border-[#9DB69A] px-4 py-2 text-sm font-medium text-[#162417] transition hover:bg-[#EEF4EA]"
                >
                  上傳 GPX
                </button>
              )}
            </div>
          )}

          {/* Trip date */}
          <div className="space-y-2">
            <label htmlFor="trip_date" className="text-sm font-medium text-[#1F331F]">
              探訪日期 *
            </label>
            <input
              id="trip_date"
              name="trip_date"
              type="date"
              required
              defaultValue={initialData.trip_date}
              className={inputCls}
            />
          </div>
        </>
      ) : (
        <>
          {/* Create mode: show GPX upload section */}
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
        </>
      )}

      {/* Always show form fields for edit mode, or for create mode when preview exists */}
      {(mode === "edit" || (mode === "create" && preview)) && (
        <>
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
            <p className="text-sm font-semibold text-[#1F331F]">入/出溪點</p>
            <p className="text-xs text-[#587155]">
              拖曳標記調整位置，系統會自動吸附到 GPX 軌跡點
            </p>
            <div className="overflow-hidden rounded-[20px] border border-[#D8E4D3]">
              {/* create mode: show draggable map after GPX parsed */}
              {mode === "create" && preview?.trackPoints && entryPosition && exitPosition ? (
                <DynamicDraggableMarkersMap
                  trackPoints={preview.trackPoints}
                  entryPosition={entryPosition}
                  exitPosition={exitPosition}
                  parkingPosition={showParkingMarker ? parkingPosition : null}
                  onPositionChange={handlePositionChange}
                  onParkingPositionChange={handleParkingPositionChange}
                  className="h-[300px] w-full"
                />
              ) : /* edit mode: replacing GPX */
              replaceGpx && preview?.trackPoints && entryPosition && exitPosition ? (
                <DynamicDraggableMarkersMap
                  trackPoints={preview.trackPoints}
                  entryPosition={entryPosition}
                  exitPosition={exitPosition}
                  parkingPosition={showParkingMarker ? parkingPosition : null}
                  onPositionChange={handlePositionChange}
                  onParkingPositionChange={handleParkingPositionChange}
                  className="h-[300px] w-full"
                />
              ) : /* edit mode: show existing GPX */
              initialData?.gpx_data && entryPosition && exitPosition ? (
                <DynamicDraggableMarkersMap
                  trackPoints={parseGpxToTrackPoints(initialData.gpx_data)}
                  entryPosition={entryPosition}
                  exitPosition={exitPosition}
                  parkingPosition={showParkingMarker ? parkingPosition : null}
                  onPositionChange={handlePositionChange}
                  onParkingPositionChange={handleParkingPositionChange}
                  className="h-[300px] w-full"
                />
              ) : (
                <div className="flex h-[300px] w-full items-center justify-center text-sm text-[#587155]">
                  上傳 GPX 後顯示地圖
                </div>
              )}
            </div>
            {/* Hidden inputs for server submission */}
            <input name="entry_lat" type="hidden" value={entryPosition?.lat ?? ""} />
            <input name="entry_lng" type="hidden" value={entryPosition?.lng ?? ""} />
            <input name="exit_lat" type="hidden" value={exitPosition?.lat ?? ""} />
            <input name="exit_lng" type="hidden" value={exitPosition?.lng ?? ""} />
          </div>

          <div className="space-y-2">
            <div className="flex items-center gap-2">
              <p className="text-sm font-semibold text-[#1F331F]">停車場座標</p>
              <button
                type="button"
                onClick={enableParkingMarker}
                disabled={!exitPosition}
                className="flex items-center gap-1 rounded-full bg-[#3b82f6] px-3 py-1 text-xs text-white transition hover:bg-[#2563eb] disabled:cursor-not-allowed disabled:opacity-50"
              >
                <span>🚗</span>
                <span>在地圖上設定</span>
              </button>
              <span
                className="group relative cursor-help text-xs text-[#9DB69A]"
                title="按下後拖曳地圖上的🚗標記來設定停車場位置"
              >
                ?
                <span className="absolute bottom-full left-1/2 mb-1 hidden w-48 -translate-x-1/2 rounded bg-[#162417] px-2 py-1 text-xs text-white opacity-0 transition-opacity group-hover:block group-hover:opacity-100">
                  按下後拖曳地圖上的🚗標記來設定停車場位置
                </span>
              </span>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1">
                <label className="text-sm font-medium text-[#1F331F]">緯度</label>
                <input
                  name="parking_lat"
                  type="number"
                  step="any"
                  value={parkingPosition?.lat ?? ""}
                  onChange={(e) => setParkingPosition((prev) => prev ? { ...prev, lat: parseFloat(e.target.value) } : null)}
                  className={inputCls}
                />
              </div>
              <div className="space-y-1">
                <label className="text-sm font-medium text-[#1F331F]">經度</label>
                <input
                  name="parking_lng"
                  type="number"
                  step="any"
                  value={parkingPosition?.lng ?? ""}
                  onChange={(e) => setParkingPosition((prev) => prev ? { ...prev, lng: parseFloat(e.target.value) } : null)}
                  className={inputCls}
                />
              </div>
            </div>
          </div>

          <div className="space-y-2">
            <p className="text-sm font-semibold text-[#1F331F]">
              時間（分鐘）
              {mode === "create" && (
                <span className="ml-1 text-xs font-normal text-[#9DB69A]">自動計算</span>
              )}
            </p>
            <div className="grid grid-cols-3 gap-4">
              <div className="space-y-1">
                <label htmlFor="approach_time_min" className="text-sm font-medium text-[#1F331F]">
                  接近
                </label>
                <input
                  id="approach_time_min"
                  name="approach_time_min"
                  type="number"
                  min={0}
                  value={approachTimeMin}
                  onChange={(e) => setApproachTimeMin(e.target.value)}
                  className={inputCls}
                />
              </div>
              <div className="space-y-1">
                <label htmlFor="tour_time_min" className="text-sm font-medium text-[#1F331F]">
                  溯行
                </label>
                <input
                  id="tour_time_min"
                  name="tour_time_min"
                  type="number"
                  min={0}
                  value={tourTimeMin}
                  onChange={(e) => setTourTimeMin(e.target.value)}
                  className={inputCls}
                />
              </div>
              <div className="space-y-1">
                <label htmlFor="return_time_min" className="text-sm font-medium text-[#1F331F]">
                  回程
                </label>
                <input
                  id="return_time_min"
                  name="return_time_min"
                  type="number"
                  min={0}
                  value={returnTimeMin}
                  onChange={(e) => setReturnTimeMin(e.target.value)}
                  className={inputCls}
                />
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

      {/* Hidden trip_report_id for edit mode */}
      {mode === "edit" && initialData && (
        <input name="trip_report_id" type="hidden" value={initialData.id} />
      )}

      <SubmitButton mode={mode} />
    </form>
  );
}
