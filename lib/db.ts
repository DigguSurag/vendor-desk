import { createClient } from "@libsql/client";
import type { Decision, Email, StageResult, Submission } from "./types";

const db = createClient({
  url: process.env.TURSO_DATABASE_URL || "file:local.db",
  authToken: process.env.TURSO_AUTH_TOKEN || undefined,
});
let ready: Promise<unknown> | null = null;
const init = () => (ready ??= db.execute(
  `CREATE TABLE IF NOT EXISTS runs(id TEXT PRIMARY KEY, created_at TEXT, vendor TEXT, country TEXT,
   tax_id TEXT, bank_account TEXT, status TEXT, summary TEXT, submission TEXT, stages TEXT, email TEXT)`));

// Pretend this is the existing vendor master from the ERP.
const MASTER = [{ vendor: "Globex Supplies Ltd", taxId: "07AAACG1234A1Z2", account: "123456789012" }];

export async function saveRun(s: Submission, status: Decision, summary: string, stages: StageResult[], email: Email) {
  await init();
  const id = crypto.randomUUID().slice(0, 8);
  await db.execute({
    sql: `INSERT INTO runs VALUES(?,?,?,?,?,?,?,?,?,?,?)`,
    args: [id, new Date().toISOString(), s.legalName || "(unnamed)", s.country || "", s.taxId || "",
      s.bankAccountNumber || "", status, summary, JSON.stringify(s), JSON.stringify(stages), JSON.stringify(email)],
  });
  return id;
}

export async function listRuns() {
  await init();
  return (await db.execute(`SELECT id,created_at,vendor,country,status,summary FROM runs ORDER BY created_at DESC LIMIT 100`)).rows as unknown as
    { id: string; created_at: string; vendor: string; country: string; status: Decision; summary: string }[];
}

export async function getRun(id: string) {
  await init();
  const r = (await db.execute({ sql: `SELECT * FROM runs WHERE id=?`, args: [id] })).rows[0];
  if (!r) return null;
  return {
    id: String(r.id), createdAt: String(r.created_at), vendor: String(r.vendor), status: String(r.status) as Decision,
    summary: String(r.summary), submission: JSON.parse(String(r.submission)) as Submission,
    stages: JSON.parse(String(r.stages)) as StageResult[], email: JSON.parse(String(r.email)) as Email,
  };
}

export async function findDuplicates(taxId: string, account: string) {
  await init();
  const hits: { vendor: string; by: "tax" | "bank" }[] = [];
  const rows = (await db.execute({
    sql: `SELECT vendor,tax_id,bank_account FROM runs WHERE status='approved' AND (tax_id=? OR bank_account=?)`,
    args: [taxId || "-", account || "-"],
  })).rows.map((r) => ({ vendor: String(r.vendor), taxId: String(r.tax_id), account: String(r.bank_account) }));
  for (const v of [...MASTER, ...rows]) {
    if (taxId && v.taxId === taxId) hits.push({ vendor: v.vendor, by: "tax" });
    if (account && v.account === account) hits.push({ vendor: v.vendor, by: "bank" });
  }
  return hits;
}

export async function resetRuns() {
  await init();
  await db.execute(`DELETE FROM runs`);
}