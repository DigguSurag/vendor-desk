import Link from "next/link";
import { listRuns } from "@/lib/db";
import { Badge } from "@/components/ui";
export const dynamic = "force-dynamic";
import ResetButton from "@/components/ResetButton";

const initials = (n: string) => n.split(" ").filter(Boolean).slice(0, 2).map((w) => w[0]).join("").toUpperCase();

export default async function Dashboard() {
    const runs = await listRuns();
    const n = (s: string) => runs.filter((r) => r.status === s).length;
    const stats: [string, number, string][] = [
        ["Total reviews", runs.length, "#5b4bff"], ["Approved", n("approved"), "#10b981"],
        ["Pending", n("pending"), "#f59e0b"], ["Rejected", n("rejected"), "#f43f5e"],
    ];
    return (
        <>
            <div className="head">
                <div><h1>Dashboard</h1><p className="muted" style={{ margin: "4px 0 0" }}>Every review, its decision, and the reasoning behind it.</p></div>
                <div className="actions">
                    {runs.length > 0 && <ResetButton />}
                    <Link href="/run" className="btn">New review</Link>
                </div>
            </div>
            <div className="stats">
                {stats.map(([k, v, c]) => (
                    <div className="stat" key={k} style={{ ["--c" as string]: c }}><b>{v}</b><span>{k}</span></div>
                ))}
            </div>
            <div className="tablewrap">
                {runs.length === 0 ? (
                    <div className="empty"><div className="big">📭</div><h3>No reviews yet</h3>
                        <p className="muted">Run your first review to see it here.</p><Link href="/run" className="btn">Start a review</Link></div>
                ) : (
                    <table>
                        <thead><tr><th>Vendor</th><th>Country</th><th>Status</th><th>Reason</th><th>When</th></tr></thead>
                        <tbody>
                            {runs.map((r) => (
                                <tr key={r.id}>
                                    <td><Link href={`/runs/${r.id}`} className="who"><span className="av">{initials(r.vendor)}</span>{r.vendor}</Link></td>
                                    <td>{r.country}</td><td><Badge d={r.status} /></td>
                                    <td className="muted">{r.summary}</td>
                                    <td className="muted">{new Date(r.created_at).toLocaleString()}</td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                )}
            </div>
        </>
    );
}