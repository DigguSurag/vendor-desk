import { getRun, reviewRun } from "@/lib/db";
import { draftEmail } from "@/lib/validate";
export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { action, note } = await req.json();
  if (action !== "approved" && action !== "rejected") return Response.json({ error: "Invalid action." }, { status: 400 });
  const clean = String(note ?? "").trim().slice(0, 500);
  if (!clean) return Response.json({ error: "Add a short note for the audit trail." }, { status: 400 });
  const run = await getRun(id);
  if (!run) return Response.json({ error: "Run not found." }, { status: 404 });
  if (run.status !== "pending") return Response.json({ error: "This review has already been decided." }, { status: 409 });

  const email = draftEmail(run.submission, action, run.stages);
  const ok = await reviewRun(id, action, clean, email);
  if (!ok) return Response.json({ error: "This review has already been decided." }, { status: 409 });
  return Response.json({ ok: true, status: action, summary: `${action === "approved" ? "Approved" : "Rejected"} by reviewer: ${clean}`, email });
}