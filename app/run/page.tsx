"use client";
import Link from "next/link";
import { useState } from "react";
import { Badge, EmailCard, Stage, Stepper } from "@/components/ui";
import { getSamples } from "@/lib/samples";
import { STAGE_NAMES } from "@/lib/types";
import type { Decision, Email, StageResult } from "@/lib/types";

type Final = { id: string; decision: Decision; summary: string; email: Email };
const DOT: Record<string, string> = { approved: "#10b981", pending: "#f59e0b", rejected: "#f43f5e" };

export default function RunPage() {
  const [text, setText] = useState(() => JSON.stringify(getSamples()[0].data, null, 2));
  const [done, setDone] = useState<StageResult[]>([]);
  const [active, setActive] = useState<string | null>(null);
  const [final, setFinal] = useState<Final | null>(null);
  const [running, setRunning] = useState(false);
  const [error, setError] = useState("");

  async function run() {
    setDone([]); setFinal(null); setError("");
    let sub: unknown;
    try { sub = JSON.parse(text); } catch { setError("The submission is not valid JSON. Check for a missing comma or quote."); return; }
    setRunning(true);
    try {
      const res = await fetch("/api/run", { method: "POST", body: JSON.stringify(sub) });
      if (!res.ok || !res.body) throw new Error(await res.text());
      const reader = res.body.getReader(), dec = new TextDecoder();
      let buf = "";
      for (;;) {
        const { done: end, value } = await reader.read();
        if (end) break;
        buf += dec.decode(value, { stream: true });
        const lines = buf.split("\n"); buf = lines.pop() ?? "";
        for (const l of lines.filter(Boolean)) {
          const e = JSON.parse(l);
          if (e.type === "start") setActive(e.stage);
          else if (e.type === "stage") setDone((d) => [...d, e]);
          else if (e.type === "done") setFinal(e);
          else if (e.type === "error") setError(e.message);
        }
      }
    } catch (e) { setError(String(e)); }
    setActive(null); setRunning(false);
  }

  const idle = !done.length && !active && !final;
  return (
    <>
      <div className="head">
        <div><h1>New vendor review</h1>
          <p className="muted" style={{ margin: "4px 0 0" }}>Pick a scenario or paste your own submission, then watch each stage run.</p></div>
      </div>
      <div className="grid">
        <div className="panel">
          <div className="row">
            {getSamples().map((s) => (
              <button key={s.label} className="chip" style={{ ["--d" as string]: DOT[s.expect] }}
                onClick={() => setText(JSON.stringify(getSamples().find((x) => x.label === s.label)!.data, null, 2))}>
                <i />{s.label}
              </button>
            ))}
          </div>
          <textarea value={text} onChange={(e) => setText(e.target.value)} spellCheck={false} aria-label="Vendor submission JSON" />
          <div className="row" style={{ marginTop: 12, marginBottom: 0 }}>
            <button className="btn" onClick={run} disabled={running}>{running ? "Reviewing…" : "Run review"}</button>
          </div>
          {error && <p style={{ color: "var(--bad)", fontWeight: 600 }}>{error}</p>}
        </div>

        <div>
          <Stepper names={STAGE_NAMES} done={done} active={active} />
          {idle && <div className="panel muted">Results appear here as each stage finishes.</div>}
          {done.map((s) => <Stage key={s.stage} s={s} />)}
          {active && <div className="running">Running {active.toLowerCase()}…</div>}
          {final && (
            <>
              <div className={`verdict ${final.decision}`}>
                <h3>Decision <Badge d={final.decision} /></h3>
                <p style={{ margin: 0 }}>{final.summary}</p>
                <p style={{ margin: "10px 0 0" }}><Link href={`/runs/${final.id}`}>Open the saved record →</Link></p>
              </div>
              <EmailCard e={final.email} />
            </>
          )}
        </div>
      </div>
    </>
  );
}