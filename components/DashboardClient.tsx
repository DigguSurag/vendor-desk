"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { Badge } from "@/components/ui";
import type { Decision } from "@/lib/types";

export interface RunRow { id: string; created_at: string; vendor: string; country: string; status: Decision; summary: string; reviewed: boolean}
const FILTERS = ["all", "approved", "pending", "rejected"] as const;
const initials = (n: string) => n.split(" ").filter(Boolean).slice(0, 2).map((w) => w[0]).join("").toUpperCase();
const hue = (s: string) => [...s].reduce((a, c) => a + c.charCodeAt(0), 0) % 360;
function ago(iso: string) {
  const m = Math.round((Date.now() - new Date(iso).getTime()) / 60000);
  if (m < 1) return "just now"; if (m < 60) return `${m} min ago`;
  const h = Math.round(m / 60); return h < 24 ? `${h} h ago` : `${Math.round(h / 24)} d ago`;
}
function exportCsv(rows: RunRow[]) {
  const esc = (v: string) => `"${v.replace(/"/g, '""')}"`;
  const csv = ["id,vendor,country,status,reason,created", ...rows.map((r) => [r.id, r.vendor, r.country, r.status, r.summary, r.created_at].map(esc).join(","))].join("\n");
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([csv], { type: "text/csv" }));
  a.download = "vendor-reviews.csv"; a.click();
}

export default function DashboardClient({ runs }: { runs: RunRow[] }) {
  const router = useRouter();
  const [q, setQ] = useState("");
  const [filter, setFilter] = useState<(typeof FILTERS)[number]>("all");
  const [oldest, setOldest] = useState(false);

  const count = (s: string) => runs.filter((r) => r.status === s).length;
  const rate = runs.length ? Math.round((count("approved") / runs.length) * 100) : 0;
  const shown = useMemo(() => {
    const t = q.trim().toLowerCase();
    const rows = runs.filter((r) => (filter === "all" || r.status === filter) && (!t || `${r.vendor} ${r.country} ${r.summary}`.toLowerCase().includes(t)));
    return oldest ? [...rows].reverse() : rows;
  }, [runs, q, filter, oldest]);
  const pct = (s: string) => (runs.length ? (count(s) / runs.length) * 100 : 0);

  return (
    <>
      <div className="stats">
        {([["Total reviews", runs.length, "#5b4bff"], ["Approved", count("approved"), "#10b981"], ["Pending", count("pending"), "#f59e0b"], ["Rejected", count("rejected"), "#f43f5e"]] as [string, number, string][]).map(([k, v, c]) => (
          <div className="stat" key={k} style={{ ["--c" as string]: c }}><b>{v}</b><span>{k}</span></div>
        ))}
      </div>

      <div className="insight">
        <div style={{ flex: 1 }}>
          <div className="insight-top"><strong>Outcomes</strong><span className="muted">{rate}% approved automatically or by review</span></div>
          <div className="bar" role="img" aria-label="Outcome split">
            <i style={{ width: `${pct("approved")}%`, background: "var(--ok)" }} />
            <i style={{ width: `${pct("pending")}%`, background: "var(--warn)" }} />
            <i style={{ width: `${pct("rejected")}%`, background: "var(--bad)" }} />
          </div>
        </div>
        {count("pending") > 0 && (
          <button className="attn" onClick={() => setFilter("pending")}>
            <b>{count("pending")}</b> waiting for a decision. <u>Review now</u>
          </button>
        )}
      </div>

      <div className="toolbar">
        <input className="search" type="search" placeholder="Search vendor, country or reason…" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search reviews" />
        <div className="seg">
          {FILTERS.map((f) => (
            <button key={f} className={filter === f ? "on" : ""} onClick={() => setFilter(f)}>
              {f}<span>{f === "all" ? runs.length : count(f)}</span>
            </button>
          ))}
        </div>
        <button className="chip" onClick={() => setOldest((o) => !o)}>{oldest ? "Oldest first" : "Newest first"}</button>
        <button className="chip" onClick={() => exportCsv(shown)}>Export CSV</button>
      </div>

      <div className="tablewrap">
        {shown.length === 0 ? (
          <div className="empty"><div className="big">🔎</div><h3>No reviews match</h3><p className="muted">Try a different search or filter.</p>
            <button className="btn ghost" onClick={() => { setQ(""); setFilter("all"); }}>Clear filters</button></div>
        ) : (
          <table>
            <thead><tr><th>Vendor</th><th>Country</th><th>Status</th><th>Reason</th><th>When</th></tr></thead>
            <tbody>
              {shown.map((r) => (
                <tr key={r.id} className="click" tabIndex={0} onClick={() => router.push(`/runs/${r.id}`)}
                  onKeyDown={(e) => e.key === "Enter" && router.push(`/runs/${r.id}`)}>
                  <td>
                    <Link href={`/runs/${r.id}`} onClick={(e) => e.stopPropagation()} className="who">
                      <span className="av" style={{ background: `linear-gradient(135deg,hsl(${hue(r.vendor)} 85% 58%),hsl(${(hue(r.vendor) + 50) % 360} 85% 62%))` }}>{initials(r.vendor)}</span>
                      <small className="tags">{r.reviewed && <em>Manually reviewed</em>}</small>
                      </Link>
                  </td>
                  <td>{r.country}</td><td><Badge d={r.status} /></td>
                  <td className="muted">{r.summary}</td>
                  <td className="muted" title={new Date(r.created_at).toLocaleString()} suppressHydrationWarning>{ago(r.created_at)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </>
  );
}