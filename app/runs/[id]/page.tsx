import Link from "next/link";
import { notFound } from "next/navigation";
import { getRun } from "@/lib/db";
import { Badge, EmailCard, Stage } from "@/components/ui";
export const dynamic = "force-dynamic";

export default async function RunDetail({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const run = await getRun(id);
  if (!run) notFound();
  return (
    <>
      <p style={{ margin: "0 0 14px" }}><Link href="/dashboard">← Back to dashboard</Link></p>
      <div className="verdict" style={{ marginBottom: 22 }}>
        <h3>{run.vendor} <Badge d={run.status} /></h3>
        <p className="muted" style={{ margin: 0 }}>{run.summary} · {new Date(run.createdAt).toLocaleString()}</p>
      </div>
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