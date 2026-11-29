"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import type { Email } from "@/lib/types";

export interface Decided { status: "approved" | "rejected"; summary: string; email: Email }

export default function ReviewActions({ id, onDecided }: { id: string; onDecided?: (d: Decided) => void }) {
  const router = useRouter();
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");

  async function go(action: "approved" | "rejected") {
    if (!note.trim()) { setErr("Add a short note for the audit trail."); return; }
    setBusy(true); setErr("");
    try {
            const res = await fetch("/api/review", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id, action, note }),
      });
      let j: Partial<Decided> & { error?: string } = {};
      try { j = await res.json(); } catch { /* not JSON, e.g. a 404 page */ }
      if (!res.ok || !j.status) { setErr(j.error || `Could not save the decision (error ${res.status}). Please try again.`); return; }
      if (onDecided) onDecided({ status: j.status, summary: j.summary ?? "", email: j.email as Email });
      else router.refresh();
    } catch {
      setErr("Network problem. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="panel review">
      <h3>This vendor needs a decision</h3>
      <p className="muted" style={{ margin: "4px 0 0" }}>Approve or reject now, or send the vendor's reply back through the checks.</p>
      <textarea className="note" value={note} onChange={(e) => setNote(e.target.value)} placeholder="Why are you making this decision? (required)" aria-label="Review note" />
      <div className="row" style={{ marginBottom: 0 }}>
        <button className="btn ok" disabled={busy} onClick={() => go("approved")}>{busy ? "Saving…" : "Approve vendor"}</button>
        <button className="btn bad" disabled={busy} onClick={() => go("rejected")}>Reject vendor</button>
        <Link href={`/run?from=${id}`} className="btn ghost">Resubmit with fixes</Link>
      </div>
      {err && <p style={{ color: "var(--bad)", fontWeight: 600, margin: "10px 0 0" }}>{err}</p>}
    </div>
  );
}