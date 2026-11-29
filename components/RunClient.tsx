"use client";
import Link from "next/link";
import { useState } from "react";
import { Badge, EmailCard, Stage, Stepper } from "@/components/ui";
import { getSamples } from "@/lib/samples";
import { STAGE_NAMES } from "@/lib/types";
import type { Decision, Email, StageResult, Submission } from "@/lib/types";
import ReviewActions from "@/components/ReviewActions";

const DOCS: [string, string][] = [["incorporation_certificate", "Certificate of incorporation"], ["tax_certificate", "Tax registration certificate"], ["bank_letter", "Bank letter or cancelled cheque"]];
const DOT: Record<string, string> = { approved: "#10b981", pending: "#f59e0b", rejected: "#f43f5e" };
const EMPTY: Submission = { legalName: "", country: "IN", taxId: "", contactEmail: "", bankAccountHolder: "", bankAccountNumber: "", bankCode: "", documents: [] };
type Final = { id: string; decision: Decision; summary: string; email: Email };

export default function RunClient({ initial, fromId }: { initial: Submission; fromId?: string }) {
    const [sub, setSub] = useState<Submission>({ ...EMPTY, ...initial });
    const [mode, setMode] = useState<"form" | "json">("form");
    const [json, setJson] = useState("");
    const [done, setDone] = useState<StageResult[]>([]);
    const [active, setActive] = useState<string | null>(null);
    const [final, setFinal] = useState<Final | null>(null);
    const [running, setRunning] = useState(false);
    const [extracting, setExtracting] = useState(false);
    const [note, setNote] = useState("");
    const [error, setError] = useState("");

    const set = (k: keyof Submission, v: string) => setSub((s) => ({ ...s, [k]: v }));
    const load = (d: Submission) => { const n = { ...EMPTY, ...d }; setSub(n); setJson(JSON.stringify(n, null, 2)); };
    const docOf = (t: string) => sub.documents.find((d) => d.type === t);
    const toggleDoc = (t: string) => setSub((s) => ({ ...s, documents: s.documents.some((d) => d.type === t) ? s.documents.filter((d) => d.type !== t) : [...s.documents, { type: t, nameOnDocument: s.legalName }] }));
    const nameDoc = (t: string, v: string) => setSub((s) => ({ ...s, documents: s.documents.map((d) => (d.type === t ? { ...d, nameOnDocument: v } : d)) }));

    function switchMode(m: "form" | "json") {
        setError("");
        if (m === "json") { setJson(JSON.stringify(sub, null, 2)); setMode("json"); return; }
        try { const p = JSON.parse(json); setSub({ ...EMPTY, ...p, documents: p.documents ?? [] }); setMode("form"); }
        catch { setError("Fix the JSON before switching to the form."); }
    }

    async function onFiles(files: FileList | null) {
        if (!files?.length) return;
        setExtracting(true); setNote(""); setError("");
        const fd = new FormData();
        Array.from(files).forEach((f) => fd.append("files", f));
        try {
            const res = await fetch("/api/extract", { method: "POST", body: fd });
            const j = await res.json();
            if (!res.ok) throw new Error(j.error || "Could not read the files.");
            load(j.submission);
            const s = j.submission as Submission;
            const filled = [s.legalName, s.taxId, s.bankAccountHolder, s.bankAccountNumber].filter(Boolean).length;
            if (filled === 0) { setError("The documents were read, but no vendor details were found in them. Check that the PDFs contain selectable text, or fill the form."); setExtracting(false); return; }
            const bad = j.files.filter((f: { ok: boolean }) => !f.ok).length;
            setNote(`Read ${j.files.length - bad} of ${j.files.length} files. Check the fields, then run the review.`);
        } catch (e) {
            const m = e instanceof Error ? e.message : String(e);
            setError(m.includes("busy or unavailable") ? "The document reader is busy right now. Try again in a minute, or fill the form or load a sample." : m);
        }
        setExtracting(false);
    }

    async function run() {
        setDone([]); setFinal(null); setError("");
        let payload: unknown = sub;
        if (mode === "json") { try { payload = JSON.parse(json); } catch { setError("The submission is not valid JSON. Check for a missing comma or quote."); return; } }
        setRunning(true);
        try {
            const res = await fetch("/api/run", { method: "POST", body: JSON.stringify({ submission: payload, parentId: fromId }) });
            if (!res.ok || !res.body) throw new Error(await res.text());
            const reader = res.body.getReader(), dec = new TextDecoder();
            let buf = "";
            for (; ;) {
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
        } catch (e) { setError(e instanceof Error ? e.message : String(e)); }
        setActive(null); setRunning(false);
    }

    const idle = !done.length && !active && !final;
    return (
        <div className="grid">
            <div className="panel">
                <label className="drop">
                    <input type="file" hidden multiple accept="application/pdf,image/png,image/jpeg" onChange={(e) => { onFiles(e.target.files); e.target.value = ""; }} />
                    {extracting ? <strong>Reading documents…</strong> : <><strong>Upload documents</strong><br />PDF or image, up to 5 files. We read them and fill the form.</>}
                </label>
                {note && <div className="notice">{note}</div>}
                {fromId && <div className="notice info">Resubmission: the previous details are loaded. Fix them and run again.</div>}

                <div className="row">
                    {getSamples().map((s) => (
                        <button key={s.label} className="chip" style={{ ["--d" as string]: DOT[s.expect] }} onClick={() => load(getSamples().find((x) => x.label === s.label)!.data)}>
                            <i />{s.label}
                        </button>
                    ))}
                </div>

                <div className="tabs">
                    <button className={mode === "form" ? "on" : ""} onClick={() => switchMode("form")}>Form</button>
                    <button className={mode === "json" ? "on" : ""} onClick={() => switchMode("json")}>JSON</button>
                </div>

                {mode === "json" ? (
                    <textarea value={json} onChange={(e) => setJson(e.target.value)} spellCheck={false} aria-label="Vendor submission JSON" />
                ) : (
                    <div className="form">
                        <div className="field full"><label>Legal name</label><input type="text" value={sub.legalName} onChange={(e) => set("legalName", e.target.value)} /></div>
                        <div className="field"><label>Country</label>
                            <select value={sub.country} onChange={(e) => set("country", e.target.value)}>
                                {["IN", "US", "GB", "DE"].map((c) => <option key={c}>{c}</option>)}
                                {!["IN", "US", "GB", "DE"].includes(sub.country) && <option>{sub.country}</option>}
                            </select></div>
                        <div className="field"><label>Tax ID</label><input type="text" value={sub.taxId} onChange={(e) => set("taxId", e.target.value)} /></div>
                        <div className="field full"><label>Contact email</label><input type="email" value={sub.contactEmail} onChange={(e) => set("contactEmail", e.target.value)} /></div>
                        <div className="field full"><label>Bank account holder</label><input type="text" value={sub.bankAccountHolder} onChange={(e) => set("bankAccountHolder", e.target.value)} /></div>
                        <div className="field"><label>Account number or IBAN</label><input type="text" value={sub.bankAccountNumber} onChange={(e) => set("bankAccountNumber", e.target.value)} /></div>
                        <div className="field"><label>IFSC or routing number</label><input type="text" value={sub.bankCode ?? ""} onChange={(e) => set("bankCode", e.target.value)} /></div>
                        <div className="field full"><label>Documents attached (and the name printed on each)</label>
                            {DOCS.map(([t, label]) => (
                                <div key={t} className="docrow" style={{ marginTop: 6 }}>
                                    <input type="checkbox" checked={!!docOf(t)} onChange={() => toggleDoc(t)} aria-label={label} />
                                    {docOf(t) ? <input type="text" value={docOf(t)?.nameOnDocument ?? ""} onChange={(e) => nameDoc(t, e.target.value)} placeholder={label} aria-label={`${label} name`} /> : <span className="muted">{label}</span>}
                                </div>
                            ))}
                        </div>
                    </div>
                )}

                <div className="row" style={{ marginTop: 14, marginBottom: 0 }}>
                    <button className="btn" onClick={run} disabled={running || extracting}>{running ? "Reviewing…" : "Run review"}</button>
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
                        {final.decision === "pending" && (
                            <ReviewActions id={final.id} onDecided={(d) => setFinal((f) => f && { ...f, decision: d.status, summary: d.summary, email: d.email })} />
                        )}
                        <EmailCard e={final.email} />
                    </>
                )}
            </div>
        </div>
    );
}