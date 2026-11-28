import { saveRun } from "@/lib/db";
import { PIPELINE, decide, draftEmail } from "@/lib/validate";
import type { StageResult, Submission } from "@/lib/types";
export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(req: Request) {
    let sub: Submission, parentId: string | undefined;
  try {
    const body = await req.json();
    parentId = body.parentId;
    sub = { documents: [], ...(body.submission ?? {}) };
  } catch { return new Response("Invalid JSON", { status: 400 }); }
  const enc = new TextEncoder();
  const stream = new ReadableStream({
    async start(c) {
      const send = (o: unknown) => c.enqueue(enc.encode(JSON.stringify(o) + "\n"));
      try {
        const stages: StageResult[] = [];
        for (const st of PIPELINE) {
          send({ type: "start", stage: st.name });
          await new Promise((r) => setTimeout(r, 700)); // slow enough to watch in a demo
          const t = Date.now();
          stages.push({ stage: st.name, checks: await st.run(sub), ms: Date.now() - t });
          send({ type: "stage", ...stages[stages.length - 1] });
        }
        const { decision, summary } = decide(stages);
        const email = draftEmail(sub, decision, stages);
        const id = await saveRun(sub, decision, summary, stages, email, parentId);
        send({ type: "done", id, decision, summary, email });
      } catch (e) { send({ type: "error", message: String(e) }); }
      c.close();
    },
  });
  return new Response(stream, { headers: { "Content-Type": "application/x-ndjson", "Cache-Control": "no-store" } });
}
