import { NextRequest, NextResponse } from "next/server";
import { createSupabasePublic } from "@/lib/supabase/server";

export async function GET(request: NextRequest) {
  const name = request.nextUrl.searchParams.get("name")?.trim() ?? "";

  if (!name || name.length < 2) {
    return NextResponse.json({ available: false, reason: "至少輸入 2 個字" });
  }

  if (name.length > 50) {
    return NextResponse.json({ available: false, reason: "名稱不得超過 50 個字" });
  }

  if (name.toLowerCase() === "anonymous") {
    return NextResponse.json({ available: false, reason: "此名稱不可使用" });
  }

  const supabase = createSupabasePublic();
  const { data } = await supabase
    .from("profiles")
    .select("id")
    .ilike("display_name", name)
    .limit(1);

  const taken = Array.isArray(data) && data.length > 0;
  return NextResponse.json({ available: !taken, reason: taken ? "此名稱已被使用" : null });
}
