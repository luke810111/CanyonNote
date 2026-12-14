"use server";

import { revalidatePath, revalidateTag } from "next/cache";
import { createSupabaseServer } from "@/lib/supabase/server";
import { validateOfficialName } from "./titles";

export type RouteActionState = { error: string | null; success?: string };

export async function manageRouteAction(
  _previous: RouteActionState,
  formData: FormData,
): Promise<RouteActionState> {
  const supabase = await createSupabaseServer();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { error: "請先登入。" };
  const { data: admin, error: adminError } = await supabase.rpc("is_route_admin");
  if (adminError || !admin) return { error: "僅管理員可以管理路線名稱。" };

  const routeId = String(formData.get("route_id") ?? "");
  const operation = String(formData.get("operation") ?? "");
  if (!routeId) return { error: "缺少路線 ID。" };
  let error;
  if (operation === "merge") {
    const targetId = String(formData.get("target_id") ?? "");
    if (!targetId || targetId === routeId) return { error: "請選擇另一條已確認的路線。" };
    ({ error } = await supabase.rpc("merge_pending_route", { source_id: routeId, target_id: targetId }));
  } else if (operation === "review") {
    const name = String(formData.get("official_name") ?? "").trim();
    const invalid = validateOfficialName(name);
    if (invalid) return { error: invalid };
    ({ error } = await supabase.rpc("review_route", { route_id: routeId, official_name: name }));
  } else {
    return { error: "不支援的操作。" };
  }
  if (error) return { error: `儲存失敗：${error.message}` };
  for (const tag of ["canyon", "explorer-routes", "media"]) revalidateTag(tag);
  revalidatePath("/", "layout");
  return { error: null, success: operation === "merge" ? "已歸入現有路線並公開。" : "正式名稱已儲存，路線已公開。" };
}
