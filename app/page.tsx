import Link from "next/link";

const CHECKS: [string, string, string][] = [
  ["pass", "Required documents", "All three documents attached."],
  ["pass", "Tax ID format", "Valid GSTIN for IN."],
  ["fail", "Bank name vs legal name", "“Rajesh Kumar Traders” does not match (31%)."],
  ["pass", "Sanctions list", "No match on the watchlist."],
];
const FEATURES = [
  { icon: "🔍", bg: "#e7e4ff", t: "Catches what people miss", d: "Bank names that don’t match, tax IDs in the wrong format, documents that belong to someone else." },
  { icon: "🛡️", bg: "#d1fae5", t: "Stops fraud early", d: "Sanctions screening and duplicate bank account detection block payment-diversion scams before the first payment." },
  { icon: "📄", bg: "#cffafe", t: "Reads the paperwork", d: "Upload certificates and bank letters. The form fills itself, and the rules do the judging." },
  { icon: "✉️", bg: "#fef3c7", t: "Writes the follow-up", d: "Missing something? The vendor gets a numbered list of exactly what to fix, drafted and ready to copy." },
  { icon: "🧑‍⚖️", bg: "#fce7f3", t: "Humans stay in charge", d: "Pending cases can be approved or rejected with a note, so every override is on the record." },
  { icon: "🧾", bg: "#ede9fe", t: "Full audit trail", d: "Every check, every decision, every resubmission, saved and searchable." },
];
const FLOW = [["Completeness", "Fields and documents are all there"], ["Format validation", "Tax ID, IBAN, IFSC and email are valid"], ["Cross-reference", "Names agree across every document"], ["Risk screening", "Sanctions and duplicate checks"]];

export default function Landing() {
  return (
    <>
      <section className="hero">
        <div>
          <span className="pill"><i className="live" />Procurement, on autopilot</span>
          <h1>Onboard vendors in seconds, <span className="grad">not inbox threads.</span></h1>
          <p className="lead">Drop in a vendor’s documents and watch every check run live. You get an approve, pending or reject decision with the reasoning, plus a reply that’s ready to send.</p>
          <div className="cta">
            <Link href="/run" className="btn big">Start a review</Link>
            <Link href="/dashboard" className="btn ghost big">View history</Link>
          </div>
          <div className="trust"><span>✓ Explainable rules</span><span>✓ Full audit trail</span><span>✓ Human override</span></div>
        </div>
        <div className="stage-wrap" aria-hidden>
          <div className="glow" />
          <div className="mock">
            <div className="mock-top"><strong>Orion Packaging Pvt Ltd</strong><span className="badge pending">pending</span></div>
            {CHECKS.map(([s, l, d], i) => (
              <div key={l} className={`check ${s} reveal`} style={{ animationDelay: `${0.5 + i * 0.45}s` }}>
                <span className="ico">{s === "pass" ? "✓" : "✕"}</span>
                <div><strong>{l}</strong><p>{d}</p></div>
              </div>
            ))}
          </div>
          <div className="float f1">🛡️ Sanctions clear</div>
          <div className="float f2">⚠️ Mismatch caught</div>
        </div>
      </section>

      <div className="strip">
        {[["4", "review stages"], ["10+", "automated checks"], ["3", "clear outcomes"], ["100%", "explained decisions"]].map(([n, l]) => (
          <div key={l}><b className="grad">{n}</b><span>{l}</span></div>
        ))}
      </div>

      <h2 className="sec-title">Everything a careful reviewer would check</h2>
      <p className="muted" style={{ margin: 0 }}>Done the same way every time, with a record of why.</p>
      <div className="cards3">
        {FEATURES.map((f) => (
          <div className="feat lift" key={f.t}>
            <div className="tile" style={{ background: f.bg }}>{f.icon}</div>
            <h3>{f.t}</h3><p>{f.d}</p>
          </div>
        ))}
      </div>

      <h2 className="sec-title">Four stages, one decision</h2>
      <div className="flow">
        {FLOW.map(([t, d], i) => (<div key={t} className="lift"><b>{i + 1}</b><strong>{t}</strong><span>{d}</span></div>))}
      </div>

      <div className="banner">
        <h2>See it catch a bad vendor</h2>
        <p>Load a sample scenario and run it in one click. No setup needed.</p>
        <Link href="/run" className="btn big">Try a sample review</Link>
      </div>
    </>
  );
}