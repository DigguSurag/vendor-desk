import { resetRuns } from "@/lib/db";
export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST() {
  await resetRuns();
  return Response.json({ ok: true });
}