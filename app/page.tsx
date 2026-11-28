import Link from "next/link";

const FEATURES = [
  { icon: "🔍", bg: "#e7e4ff", t: "Catches what people miss", d: "Bank account names that don't match, tax IDs in the wrong format, and documents that belong to someone else." },
  { icon: "🛡️", bg: "#d1fae5", t: "Stops fraud early", d: "Sanctions screening and duplicate bank account detection block payment-diversion scams before the first payment." },
  { icon: "✉️", bg: "#fef3c7", t: "Writes the follow-up", d: "When something is missing, the vendor gets a clear, numbered list of exactly what to fix." },
];
const FLOW = [
  ["Completeness", "Fields and documents are all there"],
  ["Format validation", "Tax ID, IBAN, IFSC and email are valid"],
  ["Cross-reference", "Names agree across every document"],
  ["Risk screening", "Sanctions and duplicate checks"],
];

export default function Landing() {
  return (
    <>
      <section className="hero">
        <div>
          <span className="pill">Procurement, on autopilot</span>
          <h1>Onboard vendors in seconds, <span className="grad">not inbox threads.</span></h1>
          <p className="lead">Submit a vendor and watch every check run live. You get an approve, pending or reject decision with the reasoning, and a ready-to-send reply.</p>
          <div className="cta">
            <Link href="/run" className="btn">Start a review</Link>
            <Link href="/dashboard" className="btn ghost">View history</Link>
          </div>
        </div>
        <div className="mock" aria-hidden>
          <div className="mock-top"><strong>Orion Packaging Pvt Ltd</strong><span className="badge pending">pending</span></div>
          {[
            ["pass", "Required documents", "All three documents attached."],
            ["pass", "Tax ID format", "Valid GSTIN for IN."],
            ["fail", "Bank name vs legal name", "\"Rajesh Kumar Traders\" does not match (31%)."],
            ["pass", "Sanctions list", "No match on the watchlist."],
          ].map(([s, l, d]) => (
            <div key={l} className={`check ${s}`}>
              <span className="ico">{s === "pass" ? "✓" : "✕"}</span>
              <div><strong>{l}</strong><p>{d}</p></div>
            </div>
          ))}
        </div>
      </section>

      <h2 className="sec-title">Everything a careful reviewer would check</h2>
      <p className="muted" style={{ margin: 0 }}>Done the same way every time, with a record of why.</p>
      <div className="cards3">
        {FEATURES.map((f) => (
          <div className="feat" key={f.t}>
            <div className="tile" style={{ background: f.bg }}>{f.icon}</div>
            <h3>{f.t}</h3><p>{f.d}</p>
          </div>
        ))}
      </div>

      <h2 className="sec-title">Four stages, one decision</h2>
      <div className="flow">
        {FLOW.map(([t, d], i) => (
          <div key={t}><b>{i + 1}</b><strong>{t}</strong><span>{d}</span></div>
        ))}
      </div>

      <div className="banner">
        <h2>See it catch a bad vendor</h2>
        <p>Load a sample scenario and run it in one click.</p>
        <Link href="/run" className="btn">Try a sample review</Link>
      </div>
    </>
  );
}