"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import {
  createWaypointAction,
  updateWaypointAction,
  deleteWaypointAction,
} from "@/lib/contributions/actions";

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

export interface WaypointItem {
  id: string;
  lat: number;
  lng: number;
  type: string;
  name: string | null;
  description: string | null;
  elevation: number | null;
  created_by: string | null;
}

interface WaypointManagerProps {
  waypoints: WaypointItem[];
  canyonId: string;
  canyonSlug: string;
  currentUserId: string | null;
}

// ---------------------------------------------------------------------------
// Constants
// ---------------------------------------------------------------------------

const WAYPOINT_TYPES = [
  { value: "waterfall", label: "🏔️ 瀑布" },
  { value: "pool", label: "🏊 深潭" },
  { value: "rappel", label: "🧗 垂降點" },
  { value: "danger", label: "⚠️ 危險區域" },
  { value: "photo_spot", label: "📷 拍攝點" },
  { value: "entry", label: "🟢 入溪點" },
  { value: "exit", label: "🔴 出溪點" },
];

const TYPE_LABEL: Record<string, string> = {
  waterfall: "🏔️ 瀑布",
  pool: "🏊 深潭",
  rappel: "🧗 垂降點",
  danger: "⚠️ 危險",
  photo_spot: "📷 拍攝點",
  entry: "🟢 入溪點",
  exit: "🔴 出溪點",
};

// ---------------------------------------------------------------------------
// Form state
// ---------------------------------------------------------------------------

interface FormState {
  lat: string;
  lng: string;
  type: string;
  name: string;
  description: string;
  elevation: string;
}

const EMPTY_FORM: FormState = {
  lat: "",
  lng: "",
  type: "waterfall",
  name: "",
  description: "",
  elevation: "",
};

function formToPayload(form: FormState) {
  return {
    lat: parseFloat(form.lat),
    lng: parseFloat(form.lng),
    type: form.type,
    name: form.name.trim() || null,
    description: form.description.trim() || null,
    elevation: form.elevation.trim() ? parseFloat(form.elevation) : null,
  };
}

function validateForm(form: FormState): string | null {
  const lat = parseFloat(form.lat);
  const lng = parseFloat(form.lng);
  if (isNaN(lat) || lat < -90 || lat > 90) return "緯度格式不正確（-90 ~ 90）";
  if (isNaN(lng) || lng < -180 || lng > 180) return "經度格式不正確（-180 ~ 180）";
  if (!form.type) return "請選擇類型";
  return null;
}

// ---------------------------------------------------------------------------
// WaypointForm
// ---------------------------------------------------------------------------

function WaypointForm({
  initial,
  onSubmit,
  onCancel,
  submitLabel,
}: {
  initial: FormState;
  onSubmit: (form: FormState) => void;
  onCancel: () => void;
  submitLabel: string;
}) {
  const [form, setForm] = useState<FormState>(initial);
  const [formError, setFormError] = useState<string | null>(null);

  function set(key: keyof FormState, value: string) {
    setForm((prev) => ({ ...prev, [key]: value }));
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const err = validateForm(form);
    if (err) { setFormError(err); return; }
    setFormError(null);
    onSubmit(form);
  }

  return (
    <form onSubmit={handleSubmit} className="mt-3 space-y-2 rounded-lg border border-[#C9D4BE] bg-[#F6F4EE] p-3">
      <div className="grid grid-cols-2 gap-2">
        <div>
          <label className="text-xs text-[#678264]">緯度 *</label>
          <input
            type="number"
            step="any"
            placeholder="24.xxxxx"
            value={form.lat}
            onChange={(e) => set("lat", e.target.value)}
            className="mt-0.5 w-full rounded border border-[#C9D4BE] bg-white px-2 py-1 text-xs text-[#1F331F] focus:outline-none focus:ring-1 focus:ring-[#4E654D]"
            required
          />
        </div>
        <div>
          <label className="text-xs text-[#678264]">經度 *</label>
          <input
            type="number"
            step="any"
            placeholder="121.xxxxx"
            value={form.lng}
            onChange={(e) => set("lng", e.target.value)}
            className="mt-0.5 w-full rounded border border-[#C9D4BE] bg-white px-2 py-1 text-xs text-[#1F331F] focus:outline-none focus:ring-1 focus:ring-[#4E654D]"
            required
          />
        </div>
      </div>

      <div>
        <label className="text-xs text-[#678264]">類型 *</label>
        <select
          value={form.type}
          onChange={(e) => set("type", e.target.value)}
          className="mt-0.5 w-full rounded border border-[#C9D4BE] bg-white px-2 py-1 text-xs text-[#1F331F] focus:outline-none focus:ring-1 focus:ring-[#4E654D]"
        >
          {WAYPOINT_TYPES.map((t) => (
            <option key={t.value} value={t.value}>{t.label}</option>
          ))}
        </select>
      </div>

      <div>
        <label className="text-xs text-[#678264]">名稱</label>
        <input
          type="text"
          placeholder="例：50m 大瀑"
          value={form.name}
          onChange={(e) => set("name", e.target.value)}
          className="mt-0.5 w-full rounded border border-[#C9D4BE] bg-white px-2 py-1 text-xs text-[#1F331F] focus:outline-none focus:ring-1 focus:ring-[#4E654D]"
        />
      </div>

      <div>
        <label className="text-xs text-[#678264]">描述</label>
        <textarea
          rows={2}
          placeholder="可選，補充說明"
          value={form.description}
          onChange={(e) => set("description", e.target.value)}
          className="mt-0.5 w-full resize-none rounded border border-[#C9D4BE] bg-white px-2 py-1 text-xs text-[#1F331F] focus:outline-none focus:ring-1 focus:ring-[#4E654D]"
        />
      </div>

      <div>
        <label className="text-xs text-[#678264]">海拔 (m)</label>
        <input
          type="number"
          step="any"
          placeholder="選填"
          value={form.elevation}
          onChange={(e) => set("elevation", e.target.value)}
          className="mt-0.5 w-full rounded border border-[#C9D4BE] bg-white px-2 py-1 text-xs text-[#1F331F] focus:outline-none focus:ring-1 focus:ring-[#4E654D]"
        />
      </div>

      {formError && (
        <p className="text-xs text-red-600">{formError}</p>
      )}

      <div className="flex gap-2 pt-1">
        <button
          type="submit"
          className="flex-1 rounded bg-[#2D4A2D] px-3 py-1.5 text-xs font-medium text-white hover:bg-[#1F331F]"
        >
          {submitLabel}
        </button>
        <button
          type="button"
          onClick={onCancel}
          className="flex-1 rounded border border-[#C9D4BE] px-3 py-1.5 text-xs text-[#4E654D] hover:bg-[#EEF4EA]"
        >
          取消
        </button>
      </div>
    </form>
  );
}

// ---------------------------------------------------------------------------
// WaypointManager
// ---------------------------------------------------------------------------

export default function WaypointManager({
  waypoints,
  canyonId,
  canyonSlug,
  currentUserId,
}: WaypointManagerProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [showAddForm, setShowAddForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const isLoggedIn = Boolean(currentUserId);

  function handleCreate(form: FormState) {
    const payload = formToPayload(form);
    startTransition(async () => {
      const result = await createWaypointAction({
        canyon_id: canyonId,
        canyon_slug: canyonSlug,
        ...payload,
      });
      if (result.error) { setError(result.error); return; }
      setShowAddForm(false);
      setError(null);
      router.refresh();
    });
  }

  function handleUpdate(waypointId: string, form: FormState) {
    const payload = formToPayload(form);
    startTransition(async () => {
      const result = await updateWaypointAction({
        waypoint_id: waypointId,
        canyon_slug: canyonSlug,
        ...payload,
      });
      if (result.error) { setError(result.error); return; }
      setEditingId(null);
      setError(null);
      router.refresh();
    });
  }

  function handleDelete(waypointId: string) {
    if (!confirm("確定刪除此航點？")) return;
    startTransition(async () => {
      const result = await deleteWaypointAction({
        waypoint_id: waypointId,
        canyon_slug: canyonSlug,
      });
      if (result.error) { setError(result.error); return; }
      setError(null);
      router.refresh();
    });
  }

  return (
    <div className="rounded-lg border border-[#D5DEC9] bg-[#FFFEF8] p-4">
      <div className="flex items-center justify-between">
        <h3 className="text-sm font-semibold text-[#678264]">
          航點標記
          {waypoints.length > 0 && (
            <span className="ml-1.5 rounded-full bg-[#E6EDE0] px-1.5 py-0.5 text-xs text-[#4E654D]">
              {waypoints.length}
            </span>
          )}
        </h3>
        {isLoggedIn && !showAddForm && (
          <button
            type="button"
            onClick={() => { setShowAddForm(true); setError(null); }}
            disabled={isPending}
            className="flex items-center gap-1 rounded border border-[#C9D4BE] px-2 py-1 text-xs text-[#4E654D] hover:bg-[#EEF4EA] disabled:opacity-50"
          >
            + 新增
          </button>
        )}
      </div>

      {/* Add form */}
      {showAddForm && (
        <WaypointForm
          initial={EMPTY_FORM}
          onSubmit={handleCreate}
          onCancel={() => { setShowAddForm(false); setError(null); }}
          submitLabel={isPending ? "儲存中..." : "新增航點"}
        />
      )}

      {/* Error */}
      {error && (
        <p className="mt-2 text-xs text-red-600">{error}</p>
      )}

      {/* Waypoint list */}
      {waypoints.length === 0 && !showAddForm && (
        <p className="mt-2 text-xs text-[#9EB89B]">
          {isLoggedIn ? "尚無航點，點右上角新增" : "尚無航點"}
        </p>
      )}

      {waypoints.length > 0 && (
        <ul className="mt-3 space-y-2">
          {waypoints.map((wp) => {
            const isOwner = currentUserId && wp.created_by === currentUserId;
            const isEditing = editingId === wp.id;

            return (
              <li key={wp.id} className="rounded-md border border-[#E6EDE0] bg-white p-2.5">
                {isEditing ? (
                  <WaypointForm
                    initial={{
                      lat: String(wp.lat),
                      lng: String(wp.lng),
                      type: wp.type,
                      name: wp.name ?? "",
                      description: wp.description ?? "",
                      elevation: wp.elevation != null ? String(wp.elevation) : "",
                    }}
                    onSubmit={(form) => handleUpdate(wp.id, form)}
                    onCancel={() => setEditingId(null)}
                    submitLabel={isPending ? "儲存中..." : "儲存"}
                  />
                ) : (
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="text-xs font-medium text-[#1F331F]">
                          {TYPE_LABEL[wp.type] ?? wp.type}
                        </span>
                        {wp.name && (
                          <span className="text-xs text-[#4E654D]">{wp.name}</span>
                        )}
                        {wp.elevation != null && (
                          <span className="text-xs text-[#9EB89B]">{wp.elevation} m</span>
                        )}
                      </div>
                      {wp.description && (
                        <p className="mt-0.5 text-xs text-[#678264]">{wp.description}</p>
                      )}
                      <p className="mt-0.5 font-mono text-[10px] text-[#B0C4AE]">
                        {wp.lat.toFixed(5)}, {wp.lng.toFixed(5)}
                      </p>
                    </div>

                    {isOwner && (
                      <div className="flex shrink-0 gap-1">
                        <button
                          type="button"
                          onClick={() => { setEditingId(wp.id); setError(null); }}
                          disabled={isPending}
                          className="rounded px-2 py-0.5 text-xs text-[#4E654D] hover:bg-[#EEF4EA] disabled:opacity-50"
                        >
                          編輯
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDelete(wp.id)}
                          disabled={isPending}
                          className="rounded px-2 py-0.5 text-xs text-red-500 hover:bg-red-50 disabled:opacity-50"
                        >
                          刪除
                        </button>
                      </div>
                    )}
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
