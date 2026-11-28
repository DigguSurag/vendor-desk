"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";

export default function ResetButton() {
  const router = useRouter();
  const [busy, setBusy] = useState(false);

  async function reset() {
    if (!confirm("Delete all reviews? This can't be undone.")) return;
    setBusy(true);
    await fetch("/api/reset", { method: "POST" });
    setBusy(false);
    router.refresh(); // re-fetches the dashboard data
  }

  return (
    <button className="btn ghost danger" onClick={reset} disabled={busy}>
      {busy ? "Resetting…" : "Reset demo data"}
    </button>
  );
}