import type { Check, Decision, StageResult } from "@/lib/types";

type S = Check["status"];
const ICON: Record<S, string> = { pass: "✓", warn: "!", fail: "✕", block: "⛔" };
const RANK: Record<S, number> = { pass: 0, warn: 1, fail: 2, block: 3 };
export const worst = (c: Check[]) => c.reduce<S>((w, x) => (RANK[x.status] > RANK[w] ? x.status : w), "pass");

export const Badge = ({ d }: { d: Decision }) => <span className={`badge ${d}`}>{d}</span>;

export function Stage({ s }: { s: StageResult }) {
  const w = worst(s.checks);
  return (
    <section className={`stage ${w}`}>
      <h3>{s.stage}<small>{s.checks.length} checks · {s.ms} ms</small></h3>
      {s.checks.map((c) => (
        <div key={c.id} className={`check ${c.status}`}>
          <span className="ico">{ICON[c.status]}</span>
          <div><strong>{c.label}</strong><p>{c.detail}</p></div>
        </div>
      ))}
    </section>
  );
}

export function Stepper({ names, done, active }: { names: string[]; done: StageResult[]; active: string | null }) {
  return (
    <div className="steps">
      {names.map((n, i) => {
        const r = done.find((d) => d.stage === n);
        const cls = r ? worst(r.checks) : active === n ? "active" : "";
        return (
          <div key={n} className={`step ${cls}`}>
            <span className="dot">{r ? ICON[worst(r.checks)] : i + 1}</span>{n}
          </div>
        );
      })}
    </div>
  );
}

export const EmailCard = ({ e }: { e: { subject: string; body: string; internal?: string } }) => (
  <div className="email">
    <h3>Message drafted for the vendor</h3>
    <p style={{ margin: "0 0 8px" }}><strong>{e.subject}</strong></p>
    <pre>{e.body}</pre>
    {e.internal && <p className="muted" style={{ margin: "12px 0 0", fontSize: 13 }}>Internal note (never sent): {e.internal}</p>}
  </div>
);