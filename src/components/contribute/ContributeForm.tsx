"use client";

import { useActionState, useEffect, useMemo, useState, type ChangeEvent } from "react";
import { useFormStatus } from "react-dom";
import DynamicDraggableMarkersMap from "@/components/map/DynamicDraggableMarkersMap";
import { submitTripReportAction, updateTripReportAction } from "@/lib/contributions/actions";
import { initialContributionState } from "@/lib/contributions/types";
import { parseAndValidateGpx, type GpxIngestResult } from "@/lib/gpx/ingest";
import type { TrackPoint } from "@/lib/gpx";
import type { TripReportEditData } from "@/lib/data/trips";
import { ACTIVITY_TYPES, ACTIVITY_LABELS, ACTIVITY_HELP, isActivityType, type ActivityType } from "@/lib/trips/activity";
import { editTrackPoints } from "@/lib/trips/edit-track";

/* ------------------------------------------------------------------ */
/*  Types                                                              */
/* ------------------------------------------------------------------ */

interface ContributeFormProps {
  canyons: Array<{
    id: string;
    slug: string;
    name: string;
    region: string;
    parking_lat: number | null;
    parking_lng: number | null;
    entry_lat: number | null;
    entry_lng: number | null;
    exit_lat: number | null;
    exit_lng: number | null;
  }>;
  mode?: "create" | "edit";
  initialData?: TripReportEditData;
}

/* ------------------------------------------------------------------ */
/*  Constants                                                          */
/* ------------------------------------------------------------------ */

const T_RATINGS = [
  { value: "", label: "未評級" },
  { value: "I", label: "I" },
  { value: "II", label: "II" },
  { value: "III", label: "III" },
  { value: "IV", label: "IV" },
  { value: "V", label: "V" },
  { value: "VI", label: "VI" },
];

/* ------------------------------------------------------------------ */
/*  Helpers                                                            */
/* ------------------------------------------------------------------ */

/** Extract the <name> tag from raw GPX XML string */
function extractGpxName(gpxData: string): string | null {
  const match = gpxData.match(/<name>([^<]+)<\/name>/);
  return match?.[1]?.trim() ?? null;
}

/** Format minutes: >=60 → "Xh Ym", else "Xm" */
function formatMinutes(val: string): string {
  const n = parseInt(val, 10);
  if (isNaN(n) || n <= 0) return "";
  if (n < 60) return `${n}m`;
  const h = Math.floor(n / 60);
  const m = n % 60;
  return m > 0 ? `${h}h ${m}m` : `${h}h`;
}

function normalizeName(value: string): string {
  return value
    .toLowerCase()
    .replace(/[\s_\-（）()【】\[\]｜|·．。・、]/g, "")
    .trim();
}

function haversineKm(lat1: number, lng1: number, lat2: number, lng2: number): number {
  const R = 6371;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLng = ((lng2 - lng1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLng / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

function levenshtein(a: string, b: string): number {
  if (a === b) return 0;
  if (!a.length) return b.length;
  if (!b.length) return a.length;

  const matrix = Array.from({ length: b.length + 1 }, (_, row) =>
    Array.from({ length: a.length + 1 }, (_, column) => (row === 0 ? column : column === 0 ? row : 0)),
  );

  for (let row = 1; row <= b.length; row++) {
    for (let column = 1; column <= a.length; column++) {
      const cost = a[column - 1] === b[row - 1] ? 0 : 1;
      matrix[row][column] = Math.min(
        matrix[row - 1][column] + 1,
        matrix[row][column - 1] + 1,
        matrix[row - 1][column - 1] + cost,
      );
    }
  }

  return matrix[b.length][a.length];
}

function getClosestDistanceToCanyon(
  canyon: ContributeFormProps["canyons"][number],
  preview: GpxIngestResult,
): number | null {
  const previewPoints = [
    preview.entryLat != null && preview.entryLng != null ? { lat: preview.entryLat, lng: preview.entryLng } : null,
    preview.exitLat != null && preview.exitLng != null ? { lat: preview.exitLat, lng: preview.exitLng } : null,
  ].filter((point): point is { lat: number; lng: number } => point !== null);

  const canyonPoints = [
    canyon.entry_lat != null && canyon.entry_lng != null ? { lat: canyon.entry_lat, lng: canyon.entry_lng } : null,
    canyon.exit_lat != null && canyon.exit_lng != null ? { lat: canyon.exit_lat, lng: canyon.exit_lng } : null,
    canyon.parking_lat != null && canyon.parking_lng != null ? { lat: canyon.parking_lat, lng: canyon.parking_lng } : null,
  ].filter((point): point is { lat: number; lng: number } => point !== null);

  if (previewPoints.length === 0 || canyonPoints.length === 0) return null;

  let closest = Infinity;
  for (const previewPoint of previewPoints) {
    for (const canyonPoint of canyonPoints) {
      closest = Math.min(
        closest,
        haversineKm(previewPoint.lat, previewPoint.lng, canyonPoint.lat, canyonPoint.lng),
      );
    }
  }

  return Number.isFinite(closest) ? closest : null;
}

function getSuggestedCanyonMatch(
  canyons: ContributeFormProps["canyons"],
  preview: GpxIngestResult | null,
  gpxName: string | null,
): { canyon: ContributeFormProps["canyons"][number] | null; message: string } | null {
  if (!preview) return null;

  const normalizedGpxName = normalizeName(gpxName ?? "");

  if (normalizedGpxName) {
    const nameCandidates = canyons
      .map((canyon) => {
        const normalizedCanyonName = normalizeName(canyon.name);
        const exactMatch = normalizedCanyonName === normalizedGpxName;
        const fuzzyMatch =
          exactMatch ||
          normalizedCanyonName.includes(normalizedGpxName) ||
          normalizedGpxName.includes(normalizedCanyonName) ||
          levenshtein(normalizedCanyonName, normalizedGpxName) <= 2;

        if (!fuzzyMatch) return null;

        const distanceKm = getClosestDistanceToCanyon(canyon, preview);
        if (distanceKm === null || distanceKm > 10) return null;

        return {
          canyon,
          distanceKm,
          score: exactMatch ? 0 : 1,
        };
      })
      .filter((candidate): candidate is { canyon: ContributeFormProps["canyons"][number]; distanceKm: number; score: number } => candidate !== null)
      .sort((a, b) => a.score - b.score || a.distanceKm - b.distanceKm);

    if (nameCandidates.length > 0) {
      const best = nameCandidates[0];
      return {
        canyon: best.canyon,
        message: `已依名稱自動預選「${best.canyon.name}」；最近座標差約 ${best.distanceKm.toFixed(2)} km。`,
      };
    }
  }

  const nearestByCoords = canyons
    .map((canyon) => {
      const distanceKm = getClosestDistanceToCanyon(canyon, preview);
      if (distanceKm === null) return null;
      return { canyon, distanceKm };
    })
    .filter((candidate): candidate is { canyon: ContributeFormProps["canyons"][number]; distanceKm: number } => candidate !== null)
    .sort((a, b) => a.distanceKm - b.distanceKm)[0] ?? null;

  if (nearestByCoords && nearestByCoords.distanceKm <= 1) {
    return {
      canyon: nearestByCoords.canyon,
      message: `找不到可靠名稱匹配，已依最近座標自動預選「${nearestByCoords.canyon.name}」；距離約 ${nearestByCoords.distanceKm.toFixed(2)} km。`,
    };
  }

  return {
    canyon: null,
    message: nearestByCoords
      ? `找不到 1 km 內的現有溪谷（最近為 ${nearestByCoords.canyon.name}，約 ${nearestByCoords.distanceKm.toFixed(2)} km），已切換為建立新溪谷。`
      : "沒有可用的座標候選，已切換為建立新溪谷。",
  };
}

/* ------------------------------------------------------------------ */
/*  StarRating sub-component                                           */
/* ------------------------------------------------------------------ */

function StarRating({
  value,
  onChange,
}: {
  value: number;
  onChange: (v: number) => void;
}) {
  const [hovered, setHovered] = useState(0);
  return (
    <div className="flex gap-1">
      {[1, 2, 3, 4, 5].map((star) => (
        <button
          key={star}
          type="button"
          onMouseEnter={() => setHovered(star)}
          onMouseLeave={() => setHovered(0)}
          onClick={() => onChange(star === value ? 0 : star)}
          className="text-2xl leading-none transition-transform hover:scale-110 focus:outline-none"
          aria-label={`${star} 星`}
        >
          <span
            style={{
              color: star <= (hovered || value) ? "#F59E0B" : "#D1D5DB",
            }}
          >
            ★
          </span>
        </button>
      ))}
      {value > 0 && (
        <span className="ml-1 self-center text-xs text-[#587155]">{value} / 5</span>
      )}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/*  Submit button                                                      */
/* ------------------------------------------------------------------ */

function SubmitButton({ mode = "create", disabled = false }: { mode?: "create" | "edit"; disabled?: boolean }) {
  const { pending } = useFormStatus();
  return (
    <button
      type="submit"
      disabled={pending || disabled}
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

/* ------------------------------------------------------------------ */
/*  Canyon selector (shared between create & edit)                    */
/* ------------------------------------------------------------------ */

function CanyonSelector({
  canyons,
  editMode,
  canyonMode,
  onCanyonModeChange,
  selectedCanyonId,
  onSelectedCanyonIdChange,
  newCanyonName,
  onNewCanyonNameChange,
  newCanyonRegion,
  onNewCanyonRegionChange,
  autoMatchMessage,
  initialCanyonId,
  initialCanyonName,
}: {
  canyons: ContributeFormProps["canyons"];
  editMode: boolean;
  canyonMode: "" | "select" | "create";
  onCanyonModeChange: (value: "" | "select" | "create") => void;
  selectedCanyonId: string;
  onSelectedCanyonIdChange: (value: string) => void;
  newCanyonName: string;
  onNewCanyonNameChange: (value: string) => void;
  newCanyonRegion: string;
  onNewCanyonRegionChange: (value: string) => void;
  autoMatchMessage?: string | null;
  initialCanyonId?: string;
  initialCanyonName?: string;
}) {
  return (
    <div className="space-y-3">
      <label className="text-sm font-medium text-[#1F331F]">
        溪谷路線 {!editMode && <span className="text-[#587155]">*</span>}
      </label>

      {/* In edit mode, pre-select current canyon but allow changing */}
      <select
        name="canyon_mode"
        required={!editMode}
        value={canyonMode}
        onChange={(e) => onCanyonModeChange(e.target.value as "" | "select" | "create")}
        className={inputCls}
      >
        {!editMode && <option value="">選擇方式…</option>}
        <option value="select">選擇現有溪谷</option>
        <option value="create">提出新溪谷（管理員確認後公開）</option>
      </select>

      {autoMatchMessage && (
        <p className="rounded-2xl border border-[#D5DEC9] bg-[#FFFEF8] px-4 py-3 text-xs leading-6 text-[#587155]">
          {autoMatchMessage}
        </p>
      )}

      {canyonMode === "select" && (
        <select
          name="canyon_id"
          required
          className={inputCls}
          value={selectedCanyonId || initialCanyonId || ""}
          onChange={(e) => onSelectedCanyonIdChange(e.target.value)}
        >
          <option value="">選擇溪谷…</option>
          {canyons.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name} · {c.region}
            </option>
          ))}
        </select>
      )}

      {canyonMode === "create" && (
        <div className="space-y-2">
          <input
            name="new_canyon_name"
            required
            value={newCanyonName}
            onChange={(e) => onNewCanyonNameChange(e.target.value)}
            aria-label="建議溪谷名稱"
            maxLength={100}
            placeholder={`建議溪谷名稱（不是 GPX 檔名）${editMode && initialCanyonName ? `，目前：${initialCanyonName}` : ""}`}
            className={inputCls}
          />
          <p className="text-xs leading-6 text-[#587155]">
            此名稱僅供管理員參考；確認前，路線與探訪紀錄不會公開，可至個人頁面查看。
          </p>
          <input
            name="new_canyon_region"
            required
            value={newCanyonRegion}
            onChange={(e) => onNewCanyonRegionChange(e.target.value)}
            placeholder="地區（例：宜蘭）"
            className={inputCls}
          />
        </div>
      )}
    </div>
  );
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
  const [activityType, setActivityType] = useState<ActivityType | "">(
    isActivityType(initialData?.activity_type) ? initialData.activity_type : "",
  );
  const [activityChanged, setActivityChanged] = useState(false);

  // Stats
  const [totalDropM, setTotalDropM] = useState<string>(
    initialData?.total_drop_m !== undefined && initialData.total_drop_m !== null
      ? Math.abs(initialData.total_drop_m).toString()
      : ""
  );
  const [distanceKm, setDistanceKm] = useState<string>(
    initialData?.distance_km?.toString() ?? ""
  );

  // Coordinates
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
  const [parkingPosition, setParkingPosition] = useState<{ lat: number; lng: number } | null>(
    initialData?.parking_lat && initialData?.parking_lng
      ? { lat: initialData.parking_lat, lng: initialData.parking_lng }
      : null
  );
  const [showParkingMarker, setShowParkingMarker] = useState(
    Boolean(initialData?.parking_lat && initialData?.parking_lng)
  );

  // GPX state
  const [gpxText, setGpxText] = useState("");
  const [fileName, setFileName] = useState("");
  const [gpxError, setGpxError] = useState<string | null>(null);
  const [preview, setPreview] = useState<GpxIngestResult | null>(null);
  const [replaceGpx, setReplaceGpx] = useState(false);
  const [canyonMode, setCanyonMode] = useState<"" | "select" | "create">(mode === "edit" ? "select" : "select");
  const [selectedCanyonId, setSelectedCanyonId] = useState(initialData?.canyon_id ?? "");
  const [newCanyonName, setNewCanyonName] = useState("");
  const [newCanyonRegion, setNewCanyonRegion] = useState("");
  const [autoMatchMessage, setAutoMatchMessage] = useState<string | null>(null);

  // Times
  const [approachTimeMin, setApproachTimeMin] = useState<string>(
    initialData?.approach_time_min?.toString() ?? ""
  );
  const [tourTimeMin, setTourTimeMin] = useState<string>(
    initialData?.tour_time_min?.toString() ?? ""
  );
  const [returnTimeMin, setReturnTimeMin] = useState<string>(
    initialData?.return_time_min?.toString() ?? ""
  );

  // Rating
  const [rating, setRating] = useState<number>(initialData?.rating ?? 0);

  // Difficulty defaults
  const [vRating, setVRating] = useState<string>(
    initialData?.v_rating?.toString() ?? ""
  );
  const [aRating, setARating] = useState<string>(
    initialData?.a_rating?.toString() ?? ""
  );
  const [tRating, setTRating] = useState<string>(
    initialData?.t_rating ?? ""
  );

  // Rappel
  const [rapsCount, setRapsCount] = useState<string>(
    initialData?.raps_count?.toString() ?? ""
  );
  const [longestRappelM, setLongestRappelM] = useState<string>(
    initialData?.longest_rappel_m?.toString() ?? ""
  );
  const detectedGpxName = useMemo(() => {
    if (preview && gpxText) return extractGpxName(gpxText);
    return null;
  }, [gpxText, preview]);

  useEffect(() => {
    if (mode !== "create" || !preview) return;

    const suggestedMatch = getSuggestedCanyonMatch(
      canyons,
      preview,
      detectedGpxName ?? fileName.replace(/\.gpx$/i, ""),
    );

    if (!suggestedMatch) return;

    setAutoMatchMessage(suggestedMatch.message);

    if (suggestedMatch.canyon) {
      setCanyonMode("select");
      setSelectedCanyonId(suggestedMatch.canyon.id);
      return;
    }

    setCanyonMode("create");
    setSelectedCanyonId("");
    // A filename is evidence for matching, never a route's proposed identity.
    setNewCanyonName("");
  }, [canyons, detectedGpxName, fileName, mode, preview]);

  /* ---- GPX parse ---- */
  const handleFileChange = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) {
      setGpxText(""); setFileName(""); setPreview(null); setGpxError(null); setAutoMatchMessage(null);
      return;
    }
    setFileName(file.name);
    const text = await file.text();
    const result = parseAndValidateGpx(text);

    if (result.error) { setGpxText(""); setPreview(null); setGpxError(result.error); setAutoMatchMessage(null); return; }
    if (!result.trip_date) {
      setGpxText(""); setPreview(null);
      setGpxError("此 GPX 無時間戳記，無法判斷探訪日期，不符合上傳資格");
      setAutoMatchMessage(null);
      return;
    }

    setGpxText(text);
    setPreview(result);
    setTotalDropM(result.totalDropM !== undefined && result.totalDropM !== null
      ? Math.abs(result.totalDropM).toString()
      : "");
    setDistanceKm(result.metrics.distanceKm.toFixed(2));
    setGpxError(null);

    if (result.entryLat && result.entryLng) setEntryPosition({ lat: result.entryLat, lng: result.entryLng });
    if (result.exitLat && result.exitLng) setExitPosition({ lat: result.exitLat, lng: result.exitLng });

    calculateTimes(result.trackPoints, result.entryLat!, result.entryLng!, result.exitLat!, result.exitLng!);
  };

  /* ---- Time calculation ---- */
  const calculateTimes = (
    trackPoints: TrackPoint[],
    entryLatVal: number, entryLngVal: number,
    exitLatVal: number, exitLngVal: number,
  ) => {
    if (trackPoints.length === 0) return;
    const hasTimestamps = trackPoints.some((p) => p.time !== null);
    if (!hasTimestamps) { setApproachTimeMin(""); setTourTimeMin(""); setReturnTimeMin(""); return; }

    const findNearestIndex = (lat: number, lng: number) => {
      let nearestIndex = 0, nearestDist = Infinity;
      for (let i = 0; i < trackPoints.length; i++) {
        const dist = Math.sqrt(Math.pow(trackPoints[i].lat - lat, 2) + Math.pow(trackPoints[i].lng - lng, 2));
        if (dist < nearestDist) { nearestDist = dist; nearestIndex = i; }
      }
      return nearestIndex;
    };

    const entryIndex = findNearestIndex(entryLatVal, entryLngVal);
    const exitIndex = findNearestIndex(exitLatVal, exitLngVal);
    const startTime = trackPoints[0].time;
    const entryTime = trackPoints[entryIndex].time;
    const exitTime = trackPoints[exitIndex].time;
    const endTime = trackPoints[trackPoints.length - 1].time;

    if (startTime && entryTime) {
      const approach = Math.abs(Math.round((entryTime.getTime() - startTime.getTime()) / 60000));
      setApproachTimeMin(approach > 0 ? approach.toString() : "");
    }
    if (entryTime && exitTime) {
      const tour = Math.abs(Math.round((exitTime.getTime() - entryTime.getTime()) / 60000));
      setTourTimeMin(tour > 0 ? tour.toString() : "");
    }
    if (exitTime && endTime) {
      const ret = Math.abs(Math.round((endTime.getTime() - exitTime.getTime()) / 60000));
      setReturnTimeMin(ret > 0 ? ret.toString() : "");
    }
  };

  /* ---- Draggable map callbacks ---- */
  const handlePositionChange = (
    entry: { lat: number; lng: number },
    exit: { lat: number; lng: number },
    parking?: { lat: number; lng: number } | null
  ) => {
    setEntryPosition(entry);
    setExitPosition(exit);
    if (parking) setParkingPosition(parking);

    if (preview) {
      calculateTimes(preview.trackPoints, entry.lat, entry.lng, exit.lat, exit.lng);
      const entryPoint = preview.trackPoints.find(
        (p) => Math.abs(p.lat - entry.lat) < 0.0001 && Math.abs(p.lng - entry.lng) < 0.0001,
      );
      const exitPoint = preview.trackPoints.find(
        (p) => Math.abs(p.lat - exit.lat) < 0.0001 && Math.abs(p.lng - exit.lng) < 0.0001,
      );
      if (entryPoint && exitPoint && entryPoint.ele && exitPoint.ele) {
        setTotalDropM(Math.abs(Math.round(entryPoint.ele - exitPoint.ele)).toString());
      }
    }
  };

  const handleParkingPositionChange = (position: { lat: number; lng: number }) => {
    setParkingPosition(position);
  };

  const enableParkingMarker = () => {
    if (!exitPosition) return;
    setParkingPosition({ lat: exitPosition.lat, lng: exitPosition.lng + 0.0005 });
    setShowParkingMarker(true);
  };

  /* ---- Determine active trackPoints for draggable map ---- */
  const activeTrackPoints: TrackPoint[] = (() => {
    if (preview?.trackPoints) return preview.trackPoints;
    return editTrackPoints(initialData?.simplified_track);
  })();

  const showDraggableMap = activeTrackPoints.length > 0 && entryPosition && exitPosition;

  /* ================================================================ */
  /*  RENDER                                                           */
  /* ================================================================ */
  return (
    <form action={formAction} className="space-y-6">

      {/* ========== GPX 上傳 (create mode) ========== */}
      {mode === "create" && (
        <div className="space-y-4 rounded-[28px] border border-[#C9D8C5] bg-[#FAF8F3] p-5 shadow-[0_20px_60px_rgba(22,36,23,0.06)]">
          <div className="space-y-1">
            <label htmlFor="gpx_file" className="text-base font-semibold text-[#162417]">
              上傳 GPX 軌跡檔
            </label>
            <p className="text-sm leading-6 text-[#587155]">
              成功解析後，系統會自動帶入日期與路線統計。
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
            <p className="flex items-center gap-2 text-xs text-[#587155]">
              <span>📄</span>
              <span>{fileName}</span>
              {preview && <span className="text-[#9DB69A]">· {preview.metrics.distanceKm.toFixed(1)} km · 已解析</span>}
            </p>
          )}

          {gpxError && (
            <p role="alert" className="rounded-2xl border border-[#D2A9A1] bg-[#FFF3F1] px-4 py-3 text-sm text-[#7A2E1F]">
              {gpxError}
            </p>
          )}

          {preview && (
            <p className="text-xs text-[#587155]">
              {preview.trip_date
                ? `✓ 探訪日期已帶入：${preview.trip_date}`
                : "GPX 無 time tag，請手動填寫探訪日期。"}
            </p>
          )}

          <textarea name="gpx_text" hidden value={gpxText} readOnly />
        </div>
      )}

      {/* ========== GPX 區塊 (edit mode) ========== */}
      {mode === "edit" && initialData && (
        <>
          {replaceGpx ? (
            <div className="space-y-4 rounded-[28px] border border-[#C9D8C5] bg-[#FAF8F3] p-5 shadow-[0_20px_60px_rgba(22,36,23,0.06)]">
              <div className="space-y-1">
                <label htmlFor="gpx_file_edit" className="text-base font-semibold text-[#162417]">
                  更換 GPX 軌跡檔
                </label>
                <p className="text-sm leading-6 text-[#587155]">
                  成功解析後，系統會自動更新日期與路線統計。
                </p>
              </div>

              <input
                id="gpx_file_edit"
                type="file"
                accept=".gpx"
                required
                onChange={handleFileChange}
                className={`${inputCls} file:mr-3 file:rounded-full file:border-0 file:bg-[#162417] file:px-3 file:py-1 file:text-xs file:text-[#F6F4EE]`}
              />

              {fileName && (
                <p className="flex items-center gap-2 text-xs text-[#587155]">
                  <span>📄</span>
                  <span>{fileName}</span>
                  {preview && <span className="text-[#9DB69A]">· {preview.metrics.distanceKm.toFixed(1)} km · 已解析</span>}
                </p>
              )}

              {gpxError && (
                <p role="alert" className="rounded-2xl border border-[#D2A9A1] bg-[#FFF3F1] px-4 py-3 text-sm text-[#7A2E1F]">
                  {gpxError}
                </p>
              )}

              {preview && (
                <p className="text-xs text-[#587155]">
                  {preview.trip_date ? `✓ 探訪日期已帶入：${preview.trip_date}` : "GPX 無 time tag，請手動填寫探訪日期。"}
                </p>
              )}

              <textarea name="gpx_text" hidden value={gpxText} readOnly />
            </div>
          ) : (
            <div className="flex items-center justify-between rounded-[28px] border border-[#C9D8C5] bg-[#FAF8F3] px-5 py-4">
              <p className="flex items-center gap-2 text-sm text-[#1F331F]">
                <span>📄</span>
                {initialData.gpx_data ? (
                  <span>
                    <span className="font-medium">{extractGpxName(initialData.gpx_data) ?? "GPX 軌跡"}</span>
                    {initialData.distance_km
                      ? <span className="ml-2 text-xs text-[#9DB69A]">· {Number(initialData.distance_km).toFixed(1)} km · 已上傳</span>
                      : <span className="ml-2 text-xs text-[#9DB69A]">· 已上傳</span>}
                  </span>
                ) : (
                  <span className="text-[#D2A9A1]">尚未上傳 GPX</span>
                )}
              </p>
              {initialData.gpx_data ? (
                <span className="text-xs text-[#587155]">GPX 目前不可更換</span>
              ) : (
                <button
                  type="button"
                  onClick={() => setReplaceGpx(true)}
                  className="rounded-full border border-[#9DB69A] px-3 py-1 text-xs font-medium text-[#162417] transition hover:bg-[#EEF4EA]"
                >
                  上傳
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
      )}

      {/* create mode trip date (before form body, after GPX upload) */}
      {mode === "create" && preview && (
        <div className="space-y-2">
          <label htmlFor="trip_date" className="text-sm font-medium text-[#1F331F]">
            探訪日期 *
          </label>
          <input
            id="trip_date"
            name="trip_date"
            type="date"
            required
            readOnly
            defaultValue={preview?.trip_date ?? ""}
            className={`${inputCls} cursor-not-allowed opacity-80`}
          />
          <p className="text-xs text-[#587155]">依 GPX 起點的台北時間自動帶入，無法手動修改。</p>
        </div>
      )}

      {/* ========== Form body (both modes) ========== */}
      {(mode === "edit" || (mode === "create" && preview)) && (
        <>
          <div className="space-y-2">
            <label htmlFor="activity_type" className="text-sm font-semibold text-[#1F331F]">活動類型 *</label>
            <select
              id="activity_type"
              name="activity_type"
              required
              value={activityType}
              onChange={(event) => {
                setActivityType(event.target.value as ActivityType | "");
                setActivityChanged(true);
                // A rating for one activity must not silently become another's.
                setVRating(""); setARating(""); setTRating("");
              }}
              aria-describedby="activity-help"
              className={inputCls}
            >
              <option value="">請選擇活動類型</option>
              {ACTIVITY_TYPES.map((type) => <option key={type} value={type}>{ACTIVITY_LABELS[type]}</option>)}
            </select>
            <p id="activity-help" className="text-xs leading-6 text-[#587155]">{ACTIVITY_HELP}</p>
            {activityChanged && <p className="text-xs text-amber-700">已變更活動類型：難度欄位已清空，儲存後會取代原評級；原紀錄在儲存前不會改變。</p>}
          </div>
          {/* ---------- 入/出溪點 ---------- */}
          <div className="space-y-3">
            <p className="text-sm font-semibold text-[#1F331F]">入/出溪點</p>
            <p className="text-xs text-[#587155]">可在地圖拖曳標記，或直接輸入座標</p>

            {/* Draggable map */}
            <div className="overflow-hidden rounded-[20px] border border-[#D8E4D3]">
              {showDraggableMap ? (
                <DynamicDraggableMarkersMap
                  trackPoints={activeTrackPoints}
                  entryPosition={entryPosition!}
                  exitPosition={exitPosition!}
                  parkingPosition={showParkingMarker ? parkingPosition : null}
                  onPositionChange={handlePositionChange}
                  onParkingPositionChange={handleParkingPositionChange}
                  className="h-[300px] w-full"
                />
              ) : (
                <div className="flex h-[200px] w-full items-center justify-center text-sm text-[#587155]">
                  上傳 GPX 後顯示地圖
                </div>
              )}
            </div>

            {/* Entry/Exit coordinate inputs */}
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1">
                <p className="text-xs font-medium text-[#587155]">▲ 入溪點</p>
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="text-xs text-[#9DB69A]">緯度</label>
                    <input
                      name="entry_lat"
                      type="number"
                      step="any"
                      value={entryPosition?.lat ?? ""}
                      onChange={(e) => {
                        const v = parseFloat(e.target.value);
                        setEntryPosition((prev) => prev ? { ...prev, lat: v } : { lat: v, lng: 0 });
                      }}
                      placeholder="24.xxxx"
                      className={inputCls}
                    />
                  </div>
                  <div>
                    <label className="text-xs text-[#9DB69A]">經度</label>
                    <input
                      name="entry_lng"
                      type="number"
                      step="any"
                      value={entryPosition?.lng ?? ""}
                      onChange={(e) => {
                        const v = parseFloat(e.target.value);
                        setEntryPosition((prev) => prev ? { ...prev, lng: v } : { lat: 0, lng: v });
                      }}
                      placeholder="121.xxxx"
                      className={inputCls}
                    />
                  </div>
                </div>
              </div>
              <div className="space-y-1">
                <p className="text-xs font-medium text-[#587155]">▼ 出溪點</p>
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="text-xs text-[#9DB69A]">緯度</label>
                    <input
                      name="exit_lat"
                      type="number"
                      step="any"
                      value={exitPosition?.lat ?? ""}
                      onChange={(e) => {
                        const v = parseFloat(e.target.value);
                        setExitPosition((prev) => prev ? { ...prev, lat: v } : { lat: v, lng: 0 });
                      }}
                      placeholder="24.xxxx"
                      className={inputCls}
                    />
                  </div>
                  <div>
                    <label className="text-xs text-[#9DB69A]">經度</label>
                    <input
                      name="exit_lng"
                      type="number"
                      step="any"
                      value={exitPosition?.lng ?? ""}
                      onChange={(e) => {
                        const v = parseFloat(e.target.value);
                        setExitPosition((prev) => prev ? { ...prev, lng: v } : { lat: 0, lng: v });
                      }}
                      placeholder="121.xxxx"
                      className={inputCls}
                    />
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* ---------- 路線統計 + 停車場座標（1:1） ---------- */}
          <div className="space-y-2">
            <p className="text-sm font-semibold text-[#1F331F]">路線統計</p>
            <div className="grid grid-cols-2 gap-4">
              {/* 左欄：路線統計 */}
              <div className="space-y-3">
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
                    min={0}
                    value={totalDropM}
                    onChange={(e) => setTotalDropM(e.target.value)}
                    className={inputCls}
                  />
                </div>
              </div>
              {/* 右欄：停車場座標 */}
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <label className="text-sm font-medium text-[#1F331F]">停車場座標</label>
                  <button
                    type="button"
                    onClick={enableParkingMarker}
                    disabled={!exitPosition}
                    className="flex items-center gap-1 rounded-full bg-[#3b82f6] px-2 py-0.5 text-xs text-white transition hover:bg-[#2563eb] disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    <span>🚗</span>
                    <span>地圖設定</span>
                  </button>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div className="space-y-1">
                    <label className="text-xs text-[#9DB69A]">緯度</label>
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
                    <label className="text-xs text-[#9DB69A]">經度</label>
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
            </div>
          </div>

          {/* ---------- 時間 ---------- */}
          <div className="space-y-2">
            <p className="text-sm font-semibold text-[#1F331F]">
              時間
              {mode === "create" && (
                <span className="ml-1 text-xs font-normal text-[#9DB69A]">自動計算</span>
              )}
            </p>
            <div className="grid grid-cols-3 gap-4">
              {[
                { id: "approach_time_min", label: "接近", value: approachTimeMin, setter: setApproachTimeMin },
                { id: "tour_time_min", label: "溪谷行進", value: tourTimeMin, setter: setTourTimeMin },
                { id: "return_time_min", label: "回程", value: returnTimeMin, setter: setReturnTimeMin },
              ].map(({ id, label, value, setter }) => (
                <div key={id} className="space-y-1">
                  <label htmlFor={id} className="text-sm font-medium text-[#1F331F]">
                    {label}
                  </label>
                  <input
                    id={id}
                    name={id}
                    type="number"
                    min={0}
                    value={value}
                    onChange={(e) => setter(e.target.value)}
                    placeholder="分鐘"
                    className={inputCls}
                  />
                  {value && parseInt(value) >= 60 && (
                    <p className="text-xs text-[#9DB69A]">≈ {formatMinutes(value)}</p>
                  )}
                </div>
              ))}
            </div>
          </div>

          {/* ---------- 推薦指數 ---------- */}
          <div className="space-y-2">
            <label className="text-sm font-medium text-[#1F331F]">推薦指數</label>
            <StarRating value={rating} onChange={setRating} />
            <input name="rating" type="hidden" value={rating > 0 ? rating.toString() : ""} />
          </div>

          {/* ---------- 難度 ---------- */}
          <p className="text-xs leading-6 text-[#587155]">
            {activityType === "canyoning"
              ? "溪降評級選填；V 為垂直／繩索難度、A 為水域難度、I–VI 為承諾度／時間（含撤離條件）。未評估請留白，不由 GPX 自動判斷。"
              : "溯溪與混合活動暫不填溪降評級。請在行程備註描述區段、方向、水況、直攀／高繞／折返等實際走法。"}
          </p>
          {mode === "edit" && initialData && initialData.activity_type !== "canyoning" &&
            (initialData.v_rating != null || initialData.a_rating != null || initialData.t_rating != null) && (
            <p className="text-xs text-amber-700">原紀錄仍保留舊溪降評級；未變更活動時原值保留，但不作為溯溪難度顯示。變更活動類型後會清空。</p>
          )}
          <input type="hidden" name="activity_changed" value={activityChanged ? "1" : "0"} />
          {activityType === "canyoning" && (
          <div className="grid grid-cols-3 gap-4">
            <div className="space-y-2">
              <label htmlFor="v_rating" className="text-sm font-medium text-[#1F331F]">
                V 等級 (1–7)
              </label>
              <input
                id="v_rating"
                name="v_rating"
                type="number"
                min={1}
                max={7}
                value={vRating}
                onChange={(e) => setVRating(e.target.value)}
                className={inputCls}
              />
            </div>
            <div className="space-y-2">
              <label htmlFor="a_rating" className="text-sm font-medium text-[#1F331F]">
                A 等級 (1–7)
              </label>
              <input
                id="a_rating"
                name="a_rating"
                type="number"
                min={1}
                max={7}
                value={aRating}
                onChange={(e) => setARating(e.target.value)}
                className={inputCls}
              />
            </div>
            <div className="space-y-2">
              <label htmlFor="t_rating" className="text-sm font-medium text-[#1F331F]">
                承諾度／時間 I–VI
              </label>
              <select
                id="t_rating"
                name="t_rating"
                value={tRating}
                onChange={(e) => setTRating(e.target.value)}
                className={inputCls}
              >
                {T_RATINGS.map((tr) => (
                  <option key={tr.value} value={tr.value}>
                    {tr.label}
                  </option>
                ))}
              </select>
            </div>
          </div>
          )}

          {/* ---------- 垂降 ---------- */}
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <label htmlFor="raps_count" className="text-sm font-medium text-[#1F331F]">
                垂降次數
              </label>
              <input
                id="raps_count"
                name="raps_count"
                type="number"
                min={0}
                value={rapsCount}
                onChange={(e) => setRapsCount(e.target.value)}
                className={inputCls}
              />
            </div>
            <div className="space-y-2">
              <label htmlFor="longest_rappel_m" className="text-sm font-medium text-[#1F331F]">
                最長繩距（m）
              </label>
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => setLongestRappelM((prev) => {
                    const n = parseFloat(prev) || 0;
                    return Math.max(0, n - 10).toString();
                  })}
                  className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[#9DB69A] bg-white text-lg font-bold text-[#1F331F] transition hover:bg-[#EEF4EA] active:bg-[#D5E8CE]"
                  aria-label="減 10m"
                >
                  −
                </button>
                <input
                  id="longest_rappel_m"
                  name="longest_rappel_m"
                  type="number"
                  min={0}
                  step="0.1"
                  value={longestRappelM}
                  onChange={(e) => setLongestRappelM(e.target.value)}
                  className={`${inputCls} text-center`}
                />
                <button
                  type="button"
                  onClick={() => setLongestRappelM((prev) => {
                    const n = parseFloat(prev) || 0;
                    return (n + 10).toString();
                  })}
                  className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[#9DB69A] bg-white text-lg font-bold text-[#1F331F] transition hover:bg-[#EEF4EA] active:bg-[#D5E8CE]"
                  aria-label="加 10m"
                >
                  +
                </button>
              </div>
            </div>
          </div>

          {/* ---------- 接駁資訊 ---------- */}
          <div className="space-y-2">
            <label htmlFor="shuttle_info" className="text-sm font-medium text-[#1F331F]">
              接駁資訊
            </label>
            <textarea
              id="shuttle_info"
              name="shuttle_info"
              rows={2}
              defaultValue={initialData?.shuttle_info ?? ""}
              placeholder="接駁方式說明（留空表示無接駁）"
              className={inputCls}
            />
          </div>

          {/* ---------- 備註 ---------- */}
          <div className="space-y-2">
            <label htmlFor="notes" className="text-sm font-medium text-[#1F331F]">
              備註
            </label>
            <textarea
              id="notes"
              name="notes"
              rows={5}
              defaultValue={initialData?.notes ?? ""}
              placeholder={"溪況說明（水位、瀑布狀況）\n攜帶裝備（繩子長度、確保器）\n固定點狀況（新舊、材質）\n路況（崩塌、倒木、路跡）\n其他注意事項…"}
              className={inputCls}
            />
          </div>

          {/* ---------- 溪谷路線（最後填寫） ---------- */}
          {mode === "edit" ? (
            <CanyonSelector
              canyons={canyons}
              editMode={true}
              canyonMode={canyonMode}
              onCanyonModeChange={setCanyonMode}
              selectedCanyonId={selectedCanyonId}
              onSelectedCanyonIdChange={setSelectedCanyonId}
              newCanyonName={newCanyonName}
              onNewCanyonNameChange={setNewCanyonName}
              newCanyonRegion={newCanyonRegion}
              onNewCanyonRegionChange={setNewCanyonRegion}
              autoMatchMessage={autoMatchMessage}
              initialCanyonId={initialData?.canyon_id}
              initialCanyonName={initialData?.canyon_name}
            />
          ) : (
            <CanyonSelector
              canyons={canyons}
              editMode={false}
              canyonMode={canyonMode}
              onCanyonModeChange={setCanyonMode}
              selectedCanyonId={selectedCanyonId}
              onSelectedCanyonIdChange={setSelectedCanyonId}
              newCanyonName={newCanyonName}
              onNewCanyonNameChange={setNewCanyonName}
              newCanyonRegion={newCanyonRegion}
              onNewCanyonRegionChange={setNewCanyonRegion}
              autoMatchMessage={autoMatchMessage}
            />
          )}
        </>
      )}

      {/* ---------- Error ---------- */}
      {state.error && (
        <p role="alert" className="rounded-2xl border border-[#D2A9A1] bg-[#FFF3F1] px-4 py-3 text-sm text-[#7A2E1F]">
          {state.error}
        </p>
      )}

      {/* Hidden fields */}
      {mode === "edit" && initialData && (
        <input name="trip_report_id" type="hidden" value={initialData.id} />
      )}

      <SubmitButton mode={mode} disabled={mode === "create" && !preview} />
    </form>
  );
}
