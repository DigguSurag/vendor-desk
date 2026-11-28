import { Resend } from "resend";
import { getRun, markSent } from "@/lib/db";
export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(_: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { RESEND_API_KEY, DEMO_EMAIL_TO } = process.env;
  if (!RESEND_API_KEY) return Response.json({ error: "RESEND_API_KEY is not set. Check .env.local and restart the dev server." }, { status: 503 });
  if (!DEMO_EMAIL_TO) return Response.json({ error: "DEMO_EMAIL_TO is not set. Check .env.local and restart the dev server." }, { status: 503 });

  const run = await getRun(id);
  if (!run) return Response.json({ error: "Run not found." }, { status: 404 });

  const resend = new Resend(RESEND_API_KEY);
  const vendorEmail = run.submission.contactEmail || "(no email on submission)";

  // The SDK does not throw on API errors. It returns { data, error }.
  const { data, error } = await resend.emails.send({
    from: process.env.EMAIL_FROM || "Vendor Desk <onboarding@resend.dev>",
    to: DEMO_EMAIL_TO,
    subject: `[To: ${vendorEmail}] ${run.email.subject}`,
    text: `Demo mode: this message would have been sent to ${vendorEmail}.\n\n${run.email.body}`,
  });

  if (error) {
    console.error("[send] Resend error:", error);
    return Response.json({ error: `Resend: ${error.message}` }, { status: 502 });
  }
  console.log("[send] sent, id:", data?.id);
  await markSent(id, DEMO_EMAIL_TO);
  return Response.json({ ok: true });
}