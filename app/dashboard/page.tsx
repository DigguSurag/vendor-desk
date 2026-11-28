import Link from "next/link";
import { listRuns } from "@/lib/db";
import DashboardClient from "@/components/DashboardClient";
import ResetButton from "@/components/ResetButton";
export const dynamic = "force-dynamic";

export default async function Dashboard() {
  const runs = await listRuns();
  return (
    <>
      <div className="head">
        <div><h1>Dashboard</h1><p className="muted" style={{ margin: "4px 0 0" }}>Every review, its decision, and the reasoning behind it. Click any row to open it.</p></div>
        <div className="actions">{runs.length > 0 && <ResetButton />}<Link href="/run" className="btn">New review</Link></div>
      </div>
      {runs.length === 0 ? (
        <div className="tablewrap"><div className="empty"><div className="big">📭</div><h3>No reviews yet</h3>
          <p className="muted">Run your first review to see it here.</p><Link href="/run" className="btn">Start a review</Link></div></div>
      ) : <DashboardClient runs={runs} />}
    </>
  );
}