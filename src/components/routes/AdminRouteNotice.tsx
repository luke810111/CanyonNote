"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { createSupabaseClient } from "@/lib/supabase/client";

// Browser-only, private query: never put an administrator's count in a public cache.
export default function AdminRouteNotice() {
  const pathname = usePathname();
  const [notice, setNotice] = useState<{ count: number | null } | null>(null);
  useEffect(() => {
    let active = true;
    const supabase = createSupabaseClient();
    const refresh = async () => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) { if (active) setNotice(null); return; }
      const { data: admin } = await supabase.rpc("is_route_admin");
      if (!admin) { if (active) setNotice(null); return; }
      const { count, error } = await supabase.from("canyons").select("id", { count: "exact", head: true })
        .eq("review_status", "pending");
      if (active) setNotice({ count: error ? null : count ?? 0 });
    };
    void refresh();
    window.addEventListener("focus", refresh);
    const { data: { subscription } } = supabase.auth.onAuthStateChange(() => {
      // Keep network calls outside the auth callback's lock.
      window.setTimeout(() => { if (active) void refresh(); }, 0);
    });
    return () => { active = false; subscription.unsubscribe(); window.removeEventListener("focus", refresh); };
  }, [pathname]);
  if (!notice || pathname.startsWith("/admin")) return null;
  return (
    <Link href="/admin/routes"
      className="fixed bottom-4 right-4 z-[6000] rounded-full border border-[#9DB69A] bg-[#162417] px-4 py-3 text-sm text-white shadow-lg">
      {notice.count === null ? "路線管理（數量讀取失敗）" : `待確認新路線 ${notice.count} 筆 · 路線管理`}
    </Link>
  );
}
