import Link from "next/link";
import { notFound } from "next/navigation";
import { getChildren, getRun } from "@/lib/db";
import { Badge, EmailCard, Stage } from "@/components/ui";
import ReviewActions from "@/components/ReviewActions";
export const dynamic = "force-dynamic";

export default async function RunDetail({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const run = await getRun(id);
  if (!run) notFound();
  const parent = run.parentId ? await getRun(run.parentId) : null;
  const children = await getChildren(run.id);
  return (
    <>
      <p style={{ margin: "0 0 14px" }}><Link href="/dashboard">← Back to dashboard</Link></p>
      <div className={`verdict ${run.status}`} style={{ marginBottom: 22 }}>
        <h3>{run.vendor} <Badge d={run.status} /></h3>
        <p className="muted" style={{ margin: 0 }}>{run.summary} · {new Date(run.createdAt).toLocaleString()}</p>
        {run.override && <p style={{ margin: "10px 0 0", fontWeight: 600 }}>Manual decision on {new Date(run.override.at).toLocaleString()}. Automated result was pending.</p>}
        {(parent || children.length > 0) && (
          <div className="links">
            {parent && <Link href={`/runs/${parent.id}`}>↩ Resubmission of the earlier attempt</Link>}
            {children.map((c) => <Link key={c.id} href={`/runs/${c.id}`}>↪ Later attempt ({c.status})</Link>)}
          </div>
        )}
      </div>
      {run.status === "pending" && <ReviewActions id={run.id} />}
      <div className="grid">
        <div>{run.stages.map((s) => <Stage key={s.stage} s={s} />)}</div>
        <div>
          <EmailCard e={run.email} />
          <div className="email"><h3>Original submission</h3><pre>{JSON.stringify(run.submission, null, 2)}</pre></div>
        </div>
      </div>
    </>
  );
}