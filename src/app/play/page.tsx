"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import type { Choice, EventState } from "@/lib/types";
import { getBrowserSupabase } from "@/lib/supabase-browser";

const SLUG = "night-shift-demo";

function guestId() {
  const key = "cys_guest_id";
  let id = window.localStorage.getItem(key);
  if (!id) { id = crypto.randomUUID(); window.localStorage.setItem(key, id); }
  return id;
}

export default function PlayPage() {
  const [state, setState] = useState<EventState>({ event: null, round: null });
  const [hasVoted, setHasVoted] = useState(false);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");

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
    const channel = supabase.channel(`rounds:${eventId}`).on("postgres_changes", { event: "*", schema: "public", table: "rounds", filter: `event_id=eq.${eventId}` }, () => void refresh()).subscribe();
    return () => { void supabase.removeChannel(channel); };
  }, [state.event?.id, refresh]);

  useEffect(() => {
    if (!state.round) { setHasVoted(false); return; }
    const id = window.localStorage.getItem(`cys_vote_${state.round.id}`);
    setHasVoted(Boolean(id));
  }, [state.round?.id]);

  async function vote(choice: Choice) {
    if (!state.round || hasVoted || busy) return;
    setBusy(true); setNotice("");
    try {
      const response = await fetch("/api/vote", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ roundId: state.round.id, guestId: guestId(), choice }) });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Your call could not be recorded.");
      window.localStorage.setItem(`cys_vote_${state.round.id}`, choice);
      setHasVoted(true); setNotice("Call locked in. Watch the play.");
    } catch (error) { setNotice(error instanceof Error ? error.message : "Your call could not be recorded."); }
    finally { setBusy(false); }
  }

  const round = state.round;
  const isRevealed = round?.status === "revealed";
  const total = (round?.votes_a || 0) + (round?.votes_b || 0);
  const aPercent = total ? Math.round(((round?.votes_a || 0) / total) * 100) : 50;

  return (
    <main className="spectator-shell">
      <header className="topbar"><Link className="wordmark" href="/">NIGHT SHIFT <span>/ CALL YOUR SHOT</span></Link><span className="audience-pill"><i /> CROWD IN PLAY</span></header>
      <section className="spectator-content">
        <p className="eyebrow">{state.event?.title || "NIGHT SHIFT DEMO"} <span>/</span> LIVE READ</p>
        {round?.status === "open" ? <>
          <span className="round-label"><i className="live-dot" /> ROUND {String(round.round_number).padStart(2, "0")} / MAKE YOUR CALL</span>
          <h1 className="spectator-question">{round.prompt}</h1>
          <p className="spectator-hint">One call. Lock it before the play.</p>
          <div className="prediction-buttons"><button onClick={() => void vote("a")} disabled={hasVoted || busy}><span className="pick-letter">A</span><span>{round.option_a}</span><b>↗</b></button><button onClick={() => void vote("b")} disabled={hasVoted || busy}><span className="pick-letter">B</span><span>{round.option_b}</span><b>↗</b></button></div>
          {notice && <p className="vote-notice">{notice}</p>}
          {hasVoted && <div className="waiting-card"><span className="waiting-pulse" /><div><strong>Your call is in.</strong><p>We’ll reveal the room after the play.</p></div><span className="waiting-mark">✓</span></div>}
          <p className="integrity-note">Crowd split stays hidden until predictions lock.</p>
        </> : round?.status === "locked" ? <>
          <span className="round-label"><i className="state-dot" /> ROUND {String(round.round_number).padStart(2, "0")} / LOCKED</span>
          <h1 className="spectator-question">The calls are in.<br /><em>Now we watch.</em></h1>
          <p className="spectator-hint">{round.prompt}</p>
          <div className="locked-card"><span className="lock-glyph">⌑</span><div><strong>Predictions locked</strong><p>Waiting for the operator to reveal the result.</p></div></div>
        </> : isRevealed ? <>
          <span className="round-label"><i className="state-dot" /> ROUND {String(round.round_number).padStart(2, "0")} / REVEALED</span>
          <h1 className="spectator-question">The room called<br /><em>{round.result === "a" ? round.option_a : round.option_b}.</em></h1>
          <p className="spectator-hint">{round.prompt}</p>
          <div className="reveal-card">
            <div className="crowd-bar-label"><span>CROWD SPLIT</span><span>{total} CALLS</span></div>
            <div className="crowd-bar"><span style={{ width: `${aPercent}%` }} /></div>
            <div className="split-legend"><span>{round.option_a} <b>{aPercent}%</b></span><span>{round.option_b} <b>{100 - aPercent}%</b></span></div>
            <div className="versus-row"><div><span>THE DESK</span><strong>{round.desk_pick === "a" ? round.option_a : round.option_b}</strong></div><div><span>THE RESULT</span><strong className="accent-text">{round.result === "a" ? round.option_a : round.option_b}</strong></div></div>
          </div>
          <p className="integrity-note">{hasVoted ? "Nice read. Your call is on the board." : "You joined after this call locked. Catch the next one."}</p>
        </> : <div className="waiting-room"><span className="eyebrow">BETWEEN PLAYS</span><h1 className="spectator-question">The next call<br /><em>is yours.</em></h1><p className="spectator-hint">A prediction will appear when the desk opens the next round.</p><span className="waiting-pulse" /></div>}
      </section>
      <footer className="site-footer"><span>YOUR READ. THE ROOM’S READ. THE DESK’S READ.</span><Link href={`/overlay?slug=${SLUG}`}>STREAM VIEW ↗</Link></footer>
    </main>
  );
}
