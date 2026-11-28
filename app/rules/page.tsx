import { REQUIRED_DOCS, TAX } from "@/lib/validate";

const OUTCOMES = [
  ["Approved", "Every check passes.", "approved"],
  ["Pending", "Something is missing, invalid or doesn't match. The vendor gets a list of exactly what to fix, or a reviewer decides.", "pending"],
  ["Rejected", "A hard block: sanctions match, or a tax ID or bank account already belongs to another vendor.", "rejected"],
];

export default function Rules() {
  return (
    <>
      <h1>How decisions are made</h1>
      <p className="muted" style={{ margin: "4px 0 0" }}>Every rule the desk applies. Nothing is hidden in a model.</p>

      <div className="cards3">
        {OUTCOMES.map(([t, d, c]) => (
          <div className="feat" key={t}><span className={`badge ${c}`}>{t}</span><p style={{ marginTop: 12 }}>{d}</p></div>
        ))}
      </div>

      <h2 className="sec-title">Name matching</h2>
      <p className="muted" style={{ margin: 0 }}>Legal suffixes (Pvt, Private, Ltd, Limited, LLC, Inc, GmbH and similar) and punctuation are ignored first.</p>
      <div className="cards3">
        <div className="feat"><b>92% or higher</b><p>Passes. &quot;Northwind Components Pvt Ltd&quot; matches &quot;NORTHWIND COMPONENTS PRIVATE LIMITED&quot;.</p></div>
        <div className="feat"><b>75% to 91%</b><p>Warning. The vendor is asked to confirm both names are the same entity.</p></div>
        <div className="feat"><b>Below 75%</b><p>Fails. Treated as a possible wrong account or fraud signal.</p></div>
      </div>

      <h2 className="sec-title">Required documents</h2>
      <div className="tablewrap"><table><tbody>
        {Object.values(REQUIRED_DOCS).map((d) => <tr key={d}><td style={{ textTransform: "capitalize" }}>{d}</td></tr>)}
      </tbody></table></div>

      <h2 className="sec-title">Tax ID formats</h2>
      <div className="tablewrap"><table>
        <thead><tr><th>Country</th><th>Type</th><th>Example</th></tr></thead>
        <tbody>{Object.entries(TAX).map(([c, r]) => <tr key={c}><td>{c}</td><td>{r.name}</td><td>{r.example}</td></tr>)}</tbody>
      </table></div>

      <h2 className="sec-title">Risk screening</h2>
      <div className="tablewrap"><table><tbody>
        <tr><td>Name matches a sanctions-list entry (above 85%)</td><td><span className="badge rejected">rejected</span></td></tr>
        <tr><td>Tax ID already registered to another vendor</td><td><span className="badge rejected">rejected</span></td></tr>
        <tr><td>Bank account already used by another vendor</td><td><span className="badge rejected">rejected</span></td></tr>
        <tr><td>Free email provider (Gmail, Yahoo and similar)</td><td><span className="badge pending">pending</span></td></tr>
      </tbody></table></div>
    </>
  );
}