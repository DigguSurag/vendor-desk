"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";

export default function ReviewActions({ id }: { id: string }) {
  const router = useRouter();
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");

  async function go(action: "approved" | "rejected") {
    if (!note.trim()) { setErr("Add a short note for the audit trail."); return; }
    setBusy(true); setErr("");
    const res = await fetch(`/api/runs/${id}/review`, { method: "POST", body: JSON.stringify({ action, note }) });
    setBusy(false);
    if (!res.ok) { setErr((await res.json()).error || "Something went wrong."); return; }
    router.refresh();
  }

  return (
    <div className="panel review">
      <h3>This vendor needs a decision</h3>
      <p className="muted" style={{ margin: "4px 0 0" }}>Decide now, or send the vendor's reply back through the checks.</p>
      <textarea className="note" value={note} onChange={(e) => setNote(e.target.value)} placeholder="Why are you making this decision? (required)" aria-label="Review note" />
      <div className="row" style={{ marginBottom: 0 }}>
        <button className="btn ok" disabled={busy} onClick={() => go("approved")}>Approve vendor</button>
        <button className="btn bad" disabled={busy} onClick={() => go("rejected")}>Reject vendor</button>
        <Link href={`/run?from=${id}`} className="btn ghost">Resubmit with fixes</Link>
      </div>
      {err && <p style={{ color: "var(--bad)", fontWeight: 600, margin: "10px 0 0" }}>{err}</p>}
    </div>
  );
}