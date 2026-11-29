import type { Submission } from "@/lib/types";
export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60;

const MODELS = (process.env.GEMINI_MODELS || process.env.GEMINI_MODEL || "gemini-3.5-flash,gemini-3.5-flash-lite,gemini-2.5-flash-lite")
  .split(",").map((m) => m.trim()).filter(Boolean);
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

const PROMPT = `You read vendor onboarding documents. Return ONLY a JSON object with exactly these keys:
documentType ("incorporation_certificate" | "tax_certificate" | "bank_letter" | "other"),
nameOnDocument, country (2-letter code like IN, US, GB, DE if clear, else ""), taxId,
bankAccountHolder, bankAccountNumber (the IBAN if one is printed), bankCode (IFSC or routing number; "" for IBAN), contactEmail.
Use "" for anything not on the document. Copy values exactly as printed. Never correct, normalise or guess them.`;

type Ext = Record<string, string>;
type Part = { text?: string; thought?: boolean };

const clean = (o: unknown): Ext => {
  const src = (Array.isArray(o) ? o[0] : o) as Record<string, unknown> | undefined;
  return Object.fromEntries(Object.entries(src ?? {}).map(([k, v]) => [k, String(v ?? "").trim()]));
};

// Accept "Tax Certificate", "tax_certificate", "GST registration" etc., and infer from content if the type is missing.
function kind(r: Ext): string {
  const t = (r.documentType || "").toLowerCase();
  if (t.includes("incorp")) return "incorporation_certificate";
  if (t.includes("tax") || t.includes("gst") || t.includes("vat") || t.includes("regist")) return "tax_certificate";
  if (t.includes("bank") || t.includes("cheque") || t.includes("check")) return "bank_letter";
  if (r.bankAccountNumber) return "bank_letter";
  if (r.taxId) return "tax_certificate";
  return "";
}

async function extract(file: File): Promise<Ext> {
  const data = Buffer.from(await file.arrayBuffer()).toString("base64");
  const body = JSON.stringify({
    contents: [{ parts: [{ text: PROMPT }, { inline_data: { mime_type: file.type || "application/pdf", data } }] }],
    generationConfig: { responseMimeType: "application/json", temperature: 0 },
  });
  let lastErr = "";
  for (const model of MODELS) {
    for (let attempt = 0; attempt < 2; attempt++) {
      const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`, {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-goog-api-key": process.env.GEMINI_API_KEY! },
        body,
      });
      if (res.ok) {
        const j = await res.json();
        const parts: Part[] = j.candidates?.[0]?.content?.parts ?? [];
        const text = parts.filter((p) => !p.thought).map((p) => p.text ?? "").join("").replace(/```json|```/g, "").trim();
        if (!text) {
          lastErr = `${model} returned no text (${j.candidates?.[0]?.finishReason || j.promptFeedback?.blockReason || "unknown"})`;
          break; // try the next model
        }
        try {
          const out = clean(JSON.parse(text));
          console.log(`[extract] ${file.name} via ${model}:`, out);
          return out;
        } catch { lastErr = `${model} returned invalid JSON: ${text.slice(0, 100)}`; break; }
      }
      lastErr = `${model} ${res.status}: ${(await res.text()).slice(0, 140)}`;
      if (res.status === 404 || res.status === 400) break;
      if ([429, 500, 502, 503, 504].includes(res.status)) { await sleep(1200 * (attempt + 1)); continue; }
      throw new Error(lastErr);
    }
  }
  throw new Error(`All Gemini models were busy or unavailable. Last error: ${lastErr}`);
}

export async function POST(req: Request) {
  if (!process.env.GEMINI_API_KEY) return Response.json({ error: "GEMINI_API_KEY is not set. Use the form or a sample instead." }, { status: 503 });
  const files = (await req.formData()).getAll("files").filter((f): f is File => f instanceof File);
  if (!files.length) return Response.json({ error: "No files uploaded." }, { status: 400 });
  if (files.length > 5) return Response.json({ error: "Upload at most 5 files." }, { status: 400 });
  if (files.reduce((n, f) => n + f.size, 0) > 4_000_000) return Response.json({ error: "Files are too large. Keep the total under 4 MB." }, { status: 413 });

  const settled: PromiseSettledResult<Ext>[] = [];
  for (const f of files) settled.push(...(await Promise.allSettled([extract(f)])));
  const results = settled.map((s, i) => ({
    name: files[i].name,
    ok: s.status === "fulfilled",
    error: s.status === "rejected" ? String(s.reason?.message ?? s.reason) : undefined,
    data: s.status === "fulfilled" ? s.value : ({} as Ext),
  }));
  const good: Ext[] = results.filter((r) => r.ok).map((r) => ({ ...r.data, _kind: kind(r.data) }));
  if (!good.length) return Response.json({ error: results[0]?.error || "Could not read the files." }, { status: 502 });

  const of = (k: string) => good.find((r) => r._kind === k);
  const first = (key: string) => good.map((r) => r[key]).find(Boolean) || "";
  const inc = of("incorporation_certificate"), tax = of("tax_certificate"), bank = of("bank_letter");

  const submission: Submission = {
    legalName: inc?.nameOnDocument || tax?.nameOnDocument || first("nameOnDocument"),
    country: (first("country")).toUpperCase().slice(0, 2),
    taxId: tax?.taxId || first("taxId"),
    contactEmail: first("contactEmail"),
    bankAccountHolder: bank?.bankAccountHolder || first("bankAccountHolder") || bank?.nameOnDocument || "",
    bankAccountNumber: bank?.bankAccountNumber || first("bankAccountNumber"),
    bankCode: bank?.bankCode || first("bankCode"),
    documents: good.filter((r) => r._kind).map((r) => ({ type: r._kind, nameOnDocument: r.nameOnDocument })),
  };
  return Response.json({ submission, files: results.map(({ name, ok, error }) => ({ name, ok, error })) });
}