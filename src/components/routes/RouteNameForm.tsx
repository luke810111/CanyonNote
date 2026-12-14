"use client";

import { useActionState } from "react";
import { manageRouteAction } from "@/lib/routes/actions";

export default function RouteNameForm({ route, destinations }: {
  route: { id: string; name: string; review_status: string };
  destinations: { id: string; name: string; region: string }[];
}) {
  const [state, action, pending] = useActionState(manageRouteAction, { error: null });
  const isPending = route.review_status === "pending";
  return (
    <form action={action} className="mt-4 space-y-3">
      <input type="hidden" name="route_id" value={route.id} />
      <label className="block text-sm">
        正式路線名稱
        <input name="official_name" aria-label="正式路線名稱" defaultValue={route.name} maxLength={100}
          className="mt-1 block w-full rounded-lg border border-[#9DB69A] bg-white p-2" />
      </label>
      <button name="operation" value="review" disabled={pending}
        className="rounded-lg bg-[#162417] px-4 py-2 text-sm text-white disabled:opacity-50">
        {pending ? "儲存中…" : isPending ? "確認名稱並公開" : "儲存名稱"}
      </button>
      {isPending && (
        <fieldset className="space-y-2 border-t border-[#D7DDCF] pt-3">
          <legend className="text-sm">或歸入已確認路線（所屬紀錄將公開）</legend>
          <select name="target_id" aria-label="歸入現有路線" className="w-full rounded-lg border bg-white p-2">
            <option value="">選擇現有路線…</option>
            {destinations.map((target) => (
              <option key={target.id} value={target.id}>{target.name} · {target.region}</option>
            ))}
          </select>
          <button name="operation" value="merge" disabled={pending}
            className="rounded-lg border border-[#9DB69A] px-4 py-2 text-sm disabled:opacity-50">
            歸入並公開
          </button>
        </fieldset>
      )}
      {state.error && <p role="alert" className="text-sm text-red-700">{state.error}</p>}
      {state.success && <p role="status" className="text-sm text-[#587155]">{state.success}</p>}
    </form>
  );
}
