import Link from "next/link";

export default function HomePage() {
  return (
    <main className="shell home-shell">
      <header className="topbar">
        <Link className="wordmark" href="/">NIGHT SHIFT <span>/ CALL YOUR SHOT</span></Link>
        <span className="prototype-tag">PROTOTYPE</span>
      </header>
      <section className="hero">
        <p className="eyebrow">THE CROWD HAS A CALL</p>
        <h1>Read the match.<br /><em>Call your shot.</em></h1>
        <p className="hero-copy">Make a prediction before the play. See how your read stacks up against the room and the desk.</p>
        <div className="role-grid">
          <Link className="role-card" href="/play?slug=night-shift-demo">
            <span className="role-number">01 / VIEWER</span><strong>Join the crowd</strong><span>Make a call and build a streak.</span><b>ENTER THE ROOM ↗</b>
          </Link>
          <Link className="role-card" href="/operator?slug=night-shift-demo">
            <span className="role-number">02 / OPERATOR</span><strong>Run the round</strong><span>Open, lock, and resolve predictions.</span><b>OPEN THE DESK ↗</b>
          </Link>
          <Link className="role-card" href="/overlay?slug=night-shift-demo">
            <span className="role-number">03 / BROADCAST</span><strong>Show the call</strong><span>Preview the OBS browser overlay.</span><b>VIEW OVERLAY ↗</b>
          </Link>
        </div>
        <div className="prototype-note"><span className="live-dot" /> Prototype mode <span>·</span> One active prediction <span>·</span> Guest play, no account
        </div>
      </section>
      <footer className="site-footer"><span>BUILT FOR THE MOMENT BEFORE THE FIGHT</span><span>01 / 03</span></footer>
    </main>
  );
}
