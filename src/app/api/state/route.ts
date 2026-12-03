import { NextResponse } from "next/server";
import { createServerSupabase } from "@/lib/supabase-server";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const slug = searchParams.get("slug") || "night-shift-demo";
    const supabase = createServerSupabase();
    const { data: event, error: eventError } = await supabase
      .from("events").select("id, slug, title").eq("slug", slug).maybeSingle();

    if (eventError) throw eventError;
    if (!event) return NextResponse.json({ event: null, round: null });

    const { data: round, error: roundError } = await supabase
      .from("rounds").select("*").eq("event_id", event.id)
      .order("round_number", { ascending: false }).limit(1).maybeSingle();

    if (roundError) throw roundError;
    return NextResponse.json({ event, round });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unable to load event.";
    return NextResponse.json({ error: message }, { status: 503 });
  }
}
