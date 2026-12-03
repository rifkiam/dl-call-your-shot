import { NextResponse } from "next/server";
import { createServerSupabase, isAuthorizedOperator } from "@/lib/supabase-server";
import type { Choice } from "@/lib/types";

export const dynamic = "force-dynamic";

type Body = {
  action: "open" | "lock" | "reveal";
  slug?: string;
  roundId?: string;
  prompt?: string;
  optionA?: string;
  optionB?: string;
  deskPick?: Choice;
  result?: Choice;
};

export async function POST(request: Request) {
  if (!isAuthorizedOperator(request)) {
    return NextResponse.json({ error: "Operator PIN is missing or incorrect." }, { status: 401 });
  }

  try {
    const body = await request.json() as Body;
    const supabase = createServerSupabase();

    if (body.action === "open") {
      const prompt = body.prompt?.trim();
      const optionA = body.optionA?.trim();
      const optionB = body.optionB?.trim();
      if (!prompt || !optionA || !optionB || !body.deskPick || !body.slug) {
        return NextResponse.json({ error: "Complete the prompt, both options, and desk pick." }, { status: 400 });
      }

      const { data: event, error: eventError } = await supabase
        .from("events").select("id").eq("slug", body.slug).single();
      if (eventError) throw eventError;

      const { data: previous, error: previousError } = await supabase
        .from("rounds").select("round_number, status").eq("event_id", event.id)
        .order("round_number", { ascending: false }).limit(1).maybeSingle();
      if (previousError) throw previousError;
      if (previous && previous.status !== "revealed") {
        return NextResponse.json({ error: "Resolve the current round before opening another." }, { status: 409 });
      }

      const { data: round, error } = await supabase.from("rounds").insert({
        event_id: event.id,
        round_number: (previous?.round_number || 0) + 1,
        prompt, option_a: optionA, option_b: optionB,
        desk_pick: body.deskPick, status: "open", opened_at: new Date().toISOString(),
      }).select("*").single();
      if (error) throw error;
      return NextResponse.json({ round });
    }

    if (!body.roundId) return NextResponse.json({ error: "Missing round ID." }, { status: 400 });

    if (body.action === "lock") {
      const { data, error } = await supabase.rpc("lock_prediction_round", { p_round_id: body.roundId });
      if (error) throw error;
      return NextResponse.json({ round: data });
    }

    if (body.action === "reveal") {
      if (body.result !== "a" && body.result !== "b") {
        return NextResponse.json({ error: "Choose the result before revealing." }, { status: 400 });
      }
      const { data: round, error } = await supabase.from("rounds").update({
        result: body.result, status: "revealed", revealed_at: new Date().toISOString(),
      }).eq("id", body.roundId).eq("status", "locked").select("*").maybeSingle();
      if (error) throw error;
      if (!round) return NextResponse.json({ error: "Round must be locked before reveal." }, { status: 409 });
      return NextResponse.json({ round });
    }

    return NextResponse.json({ error: "Unknown operator action." }, { status: 400 });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unable to update round.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
