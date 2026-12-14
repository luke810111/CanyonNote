import { NextRequest, NextResponse } from "next/server";
import { createSupabaseServer } from "@/lib/supabase/server";

export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ tripId: string }> }
) {
  const { tripId } = await params;

  // RLS allows the owner/admin to download a pending report without making it public.
  const supabase = await createSupabaseServer();

  const { data, error } = await supabase
    .from("trip_reports")
    .select("gpx_data, trip_date, canyon_id")
    .eq("id", tripId)
    .single();

  if (error || !data) {
    return NextResponse.json({ error: "Trip not found" }, { status: 404 });
  }

  if (!data.gpx_data) {
    return NextResponse.json({ error: "No GPX data for this trip" }, { status: 404 });
  }

  // Download retains the original track name; public titles use the official route name.
  const gpxNameMatch =
    data.gpx_data.match(/<trk>[\s\S]*?<name>([^<]+)<\/name>/) ??
    data.gpx_data.match(/<name>([^<]+)<\/name>/);
  const gpxName = gpxNameMatch?.[1]?.trim();
  // Sanitize: remove characters that cause issues in Content-Disposition headers
  const safeName = gpxName ? gpxName.replace(/["\r\n]/g, "_") : null;
  const filename = safeName ? `${safeName}.gpx` : `canyonnote-${data.trip_date ?? tripId}.gpx`;

  // Use RFC 5987 encoding for UTF-8 filenames (handles Chinese characters and spaces)
  const encodedFilename = encodeURIComponent(filename);

  return new NextResponse(data.gpx_data, {
    status: 200,
    headers: {
      "Content-Type": "application/gpx+xml",
      "Content-Disposition": `attachment; filename="gpx.gpx"; filename*=UTF-8''${encodedFilename}`,
      "Cache-Control": "private, no-store",
    },
  });
}
