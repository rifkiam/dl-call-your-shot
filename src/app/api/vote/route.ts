import { NextResponse } from "next/server";
import { createServerSupabase } from "@/lib/supabase-server";
import type { Choice } from "@/lib/types";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  try {
    const body = await request.json() as { roundId?: string; guestId?: string; choice?: Choice };
    if (!body.roundId || !body.guestId || !body.choice || !["a", "b"].includes(body.choice)) {
      return NextResponse.json({ error: "A round, guest ID, and valid choice are required." }, { status: 400 });
    }

    const supabase = createServerSupabase();
    const { data, error } = await supabase.rpc("submit_prediction_vote", {
      p_round_id: body.roundId,
      p_guest_id: body.guestId,
      p_choice: body.choice,
    });
    if (error) throw error;
    if (!data?.accepted) {
      const status = data?.reason === "already_voted" ? 409 : 400;
      return NextResponse.json({ error: data?.reason || "Vote was not accepted." }, { status });
    }
    return NextResponse.json({ accepted: true });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unable to submit vote.";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
