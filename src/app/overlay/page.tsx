"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import type { EventState } from "@/lib/types";
import { getBrowserSupabase } from "@/lib/supabase-browser";

const SLUG = "night-shift-demo";

export default function OverlayPage() {
  const [state, setState] = useState<EventState>({ event: null, round: null });
  const refresh = useCallback(async () => {
    const response = await fetch(`/api/state?slug=${SLUG}`, { cache: "no-store" });
    const data = await response.json();
    if (response.ok) setState(data);
  }, []);
  useEffect(() => { void refresh(); const timer = setInterval(() => void refresh(), 5000); return () => clearInterval(timer); }, [refresh]);
  useEffect(() => {
    const supabase = getBrowserSupabase();
    const eventId = state.event?.id;
    if (!supabase || !eventId) return;
    const channel = supabase.channel(`overlay:${eventId}`).on("postgres_changes", { event: "*", schema: "public", table: "rounds", filter: `event_id=eq.${eventId}` }, () => void refresh()).subscribe();
    return () => { void supabase.removeChannel(channel); };
  }, [state.event?.id, refresh]);

  const round = state.round;
  const total = (round?.votes_a || 0) + (round?.votes_b || 0);
  const aPercent = total ? Math.round(((round?.votes_a || 0) / total) * 100) : 50;
  const reveal = round?.status === "revealed";

  return (
    <main className="overlay-page">
      <div className="overlay-card">
        <div className="overlay-top"><span className="overlay-brand">NS <b> / CALL YOUR SHOT</b></span><span className={round?.status === "open" ? "overlay-state is-open" : "overlay-state"}><i />{round?.status === "open" ? "PREDICTIONS OPEN" : reveal ? "CALL REVEALED" : round?.status === "locked" ? "PREDICTIONS LOCKED" : "BETWEEN PLAYS"}</span></div>
        <div className="overlay-main">
          <div className="overlay-copy"><span className="overlay-kicker">{state.event?.title || "NIGHT SHIFT"} {round ? `· ROUND ${String(round.round_number).padStart(2, "0")}` : "· LIVE READ"}</span><h1>{round?.prompt || "The next call is yours."}</h1><div className="overlay-options"><span><i>A</i>{round?.option_a || "SAPPHIRE"}</span><span><i>B</i>{round?.option_b || "AMBER"}</span></div></div>
          {round && round.status !== "open" && <div className="overlay-result"><span>{reveal ? "THE ROOM CALLED" : "CROWD CALLS"}</span><strong>{reveal ? (round.result === "a" ? round.option_a : round.option_b) : `${total} VOTES`}</strong><div className="overlay-meter"><i style={{ width: `${aPercent}%` }} /></div><small>{round.option_a} {aPercent}% <b>·</b> {round.option_b} {100 - aPercent}%</small>{reveal && <label>DESK PICK: {round.desk_pick === "a" ? round.option_a : round.option_b}</label>}</div>}
        </div>
        <div className="overlay-footer"><span>SCAN TO MAKE YOUR CALL</span><span className="fake-qr" aria-label="QR code placeholder"><i /><i /><i /><i /><i /><i /><i /><i /><i /></span><Link href={`/play?slug=${SLUG}`}>JOIN THE CROWD ↗</Link></div>
      </div>
      <Link className="overlay-exit" href="/">PROTOTYPE OVERLAY · BACK TO HOME</Link>
    </main>
  );
}
