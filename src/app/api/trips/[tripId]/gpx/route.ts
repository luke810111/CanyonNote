import { NextRequest, NextResponse } from "next/server";
import { createSupabasePublic } from "@/lib/supabase/server";

export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ tripId: string }> }
) {
  const { tripId } = await params;

  const supabase = createSupabasePublic();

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

  // Extract <name> tag from GPX (matches Garmin original filename)
  const gpxNameMatch = data.gpx_data.match(/<name>([^<]+)<\/name>/);
  const gpxName = gpxNameMatch?.[1]?.trim();
  const filename = gpxName ? `${gpxName}.gpx` : `canyonnote-${data.trip_date ?? tripId}.gpx`;

  return new NextResponse(data.gpx_data, {
    status: 200,
    headers: {
      "Content-Type": "application/gpx+xml",
      "Content-Disposition": `attachment; filename="${filename}"`,
      "Cache-Control": "public, max-age=3600",
    },
  });
}
