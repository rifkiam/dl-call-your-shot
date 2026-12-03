"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import type { Choice, EventState } from "@/lib/types";

const SLUG = "night-shift-demo";

export default function OperatorPage() {
  const [state, setState] = useState<EventState>({ event: null, round: null });
  const [pin, setPin] = useState("");
  const [prompt, setPrompt] = useState("Who wins the next fight?");
  const [optionA, setOptionA] = useState("SAPPHIRE");
  const [optionB, setOptionB] = useState("AMBER");
  const [deskPick, setDeskPick] = useState<Choice>("a");
  const [result, setResult] = useState<Choice>("a");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const refresh = useCallback(async () => {
    const response = await fetch(`/api/state?slug=${SLUG}`, { cache: "no-store" });
    const data = await response.json();
    if (response.ok) setState(data);
    else setError(data.error || "Could not connect to Supabase.");
  }, []);

  useEffect(() => { void refresh(); const timer = setInterval(() => void refresh(), 4000); return () => clearInterval(timer); }, [refresh]);

  async function act(payload: Record<string, unknown>) {
    setError(""); setBusy(true);
    try {
      const response = await fetch("/api/round", {
        method: "POST", headers: { "content-type": "application/json", "x-operator-pin": pin },
        body: JSON.stringify({ slug: SLUG, ...payload }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Operator action failed.");
      await refresh();
    } catch (e) { setError(e instanceof Error ? e.message : "Operator action failed."); }
    finally { setBusy(false); }
  }

  const round = state.round;
  const open = !round || round.status === "revealed";

  return (
    <main className="app-shell">
      <header className="topbar app-topbar"><Link className="wordmark" href="/">NIGHT SHIFT <span>/ CALL YOUR SHOT</span></Link><span className="prototype-tag">OPERATOR DESK</span></header>
      <div className="page-heading"><div><p className="eyebrow">CONTROL ROOM / {state.event?.title || "NIGHT SHIFT DEMO"}</p><h1>Run the <em>round.</em></h1></div><Link className="text-link" href={`/overlay?slug=${SLUG}`} target="_blank">OPEN OVERLAY ↗</Link></div>
      {error && <div className="alert">{error}</div>}
      <div className="operator-grid">
        <section className="panel setup-panel">
          <div className="panel-heading"><span className="step-index">01</span><div><h2>Prediction setup</h2><p>Keep the call clear and quick to answer.</p></div></div>
          <label className="field-label">OPERATOR PIN<input type="password" value={pin} onChange={e => setPin(e.target.value)} placeholder="Set in your local environment" autoComplete="current-password" /></label>
          <label className="field-label">THE QUESTION<input value={prompt} onChange={e => setPrompt(e.target.value)} maxLength={100} /></label>
          <div className="two-fields"><label className="field-label">OPTION A<input value={optionA} onChange={e => setOptionA(e.target.value)} maxLength={30} /></label><label className="field-label">OPTION B<input value={optionB} onChange={e => setOptionB(e.target.value)} maxLength={30} /></label></div>
          <div className="field-label">DESK CALL<div className="choice-row"><button className={deskPick === "a" ? "choice selected" : "choice"} onClick={() => setDeskPick("a")}>{optionA || "Option A"}</button><button className={deskPick === "b" ? "choice selected" : "choice"} onClick={() => setDeskPick("b")}>{optionB || "Option B"}</button></div></div>
          <button className="primary-button" disabled={busy || !open || !pin} onClick={() => void act({ action: "open", prompt, optionA, optionB, deskPick })}>{busy ? "WORKING…" : "OPEN PREDICTION ROUND ↗"}</button>
          <p className="helper">New rounds are available after the current result is revealed.</p>
        </section>
        <section className="panel live-panel">
          <div className="panel-heading"><span className="step-index">02</span><div><h2>Live round</h2><p>Operator-controlled. No game telemetry required.</p></div></div>
          {round ? <>
            <div className="round-kicker"><span className={round.status === "open" ? "live-dot" : "state-dot"} /> ROUND {String(round.round_number).padStart(2, "0")} <span>·</span> {round.status.toUpperCase()}</div>
            <h3 className="live-question">{round.prompt}</h3>
            <div className="live-options"><div><span>A</span>{round.option_a}</div><div><span>B</span>{round.option_b}</div></div>
            {round.status !== "open" && <div className="vote-stats"><div><span>CROWD · {round.votes_a ?? 0} CALLS</span><strong>{round.option_a} <small>{round.votes_a ?? 0}</small></strong></div><div><span>CROWD · {round.votes_b ?? 0} CALLS</span><strong>{round.option_b} <small>{round.votes_b ?? 0}</small></strong></div></div>}
            {round.status === "open" && <button className="primary-button lock-button" disabled={busy || !pin} onClick={() => void act({ action: "lock", roundId: round.id })}>LOCK PREDICTIONS</button>}
            {round.status === "locked" && <><div className="field-label result-label">WHO WON THE PLAY?<div className="choice-row"><button className={result === "a" ? "choice selected" : "choice"} onClick={() => setResult("a")}>{round.option_a}</button><button className={result === "b" ? "choice selected" : "choice"} onClick={() => setResult("b")}>{round.option_b}</button></div></div><button className="primary-button" disabled={busy || !pin} onClick={() => void act({ action: "reveal", roundId: round.id, result })}>REVEAL THE CALL ↗</button></>}
            {round.status === "revealed" && <div className="revealed-chip">RESULT: {round.result === "a" ? round.option_a : round.option_b} <span>·</span> DESK: {round.desk_pick === "a" ? round.option_a : round.option_b}</div>}
          </> : <div className="empty-state"><span className="empty-icon">＋</span><strong>No live prediction</strong><p>Open a round when the next moment is still ahead.</p></div>}
          <div className="share-links"><Link href={`/play?slug=${SLUG}`} target="_blank">VIEWER PAGE ↗</Link><Link href={`/overlay?slug=${SLUG}`} target="_blank">BROWSER OVERLAY ↗</Link></div>
        </section>
      </div>
      <footer className="site-footer"><span>LOCK BEFORE THE PLAY STARTS</span><Link href="/">BACK TO HOME</Link></footer>
    </main>
  );
}
