import { createClient } from "@libsql/client";
import type { Decision, Email, Override, StageResult, Submission } from "./types";

const db = createClient({
  url: process.env.TURSO_DATABASE_URL || "file:local.db",
  authToken: process.env.TURSO_AUTH_TOKEN || undefined,
});
let ready: Promise<unknown> | null = null;
const init = () => (ready ??= (async () => {
  await db.execute(`CREATE TABLE IF NOT EXISTS runs(id TEXT PRIMARY KEY, created_at TEXT, vendor TEXT, country TEXT,
    tax_id TEXT, bank_account TEXT, status TEXT, summary TEXT, submission TEXT, stages TEXT, email TEXT)`);
  // Migration: add new columns to existing tables; errors mean "already added".
  for (const col of ["override TEXT", "parent_id TEXT", "sent TEXT"]) {
    try { await db.execute(`ALTER TABLE runs ADD COLUMN ${col}`); } catch { /* exists */ }
  }
})());

const MASTER = [{ vendor: "Globex Supplies Ltd", taxId: "07AAACG1234A1Z2", account: "123456789012" }];

export async function saveRun(s: Submission, status: Decision, summary: string, stages: StageResult[], email: Email, parentId?: string) {
  await init();
  const id = crypto.randomUUID().slice(0, 8);
  await db.execute({
    sql: `INSERT INTO runs(id,created_at,vendor,country,tax_id,bank_account,status,summary,submission,stages,email,parent_id)
          VALUES(?,?,?,?,?,?,?,?,?,?,?,?)`,
    args: [id, new Date().toISOString(), s.legalName || "(unnamed)", s.country || "", s.taxId || "", s.bankAccountNumber || "",
      status, summary, JSON.stringify(s), JSON.stringify(stages), JSON.stringify(email), parentId ?? null],
  });
  return id;
}

export async function listRuns() {
  await init();
  const rows = (await db.execute(
    `SELECT id,created_at,vendor,country,status,summary,override IS NOT NULL AS reviewed
     FROM runs ORDER BY created_at DESC LIMIT 200`)).rows;
  return rows.map((r) => ({
    id: String(r.id), created_at: String(r.created_at), vendor: String(r.vendor), country: String(r.country),
    status: String(r.status) as Decision, summary: String(r.summary),
    reviewed: Number(r.reviewed) === 1,
  }));
}

export async function getRun(id: string) {
  await init();
  const r = (await db.execute({ sql: `SELECT * FROM runs WHERE id=?`, args: [id] })).rows[0];
  if (!r) return null;
  return {
    id: String(r.id), createdAt: String(r.created_at), vendor: String(r.vendor), status: String(r.status) as Decision,
    summary: String(r.summary), submission: JSON.parse(String(r.submission)) as Submission,
    stages: JSON.parse(String(r.stages)) as StageResult[], email: JSON.parse(String(r.email)) as Email,
    parentId: r.parent_id ? String(r.parent_id) : null,
    override: r.override ? (JSON.parse(String(r.override)) as Override) : null,
  };
}

export async function getChildren(id: string) {
  await init();
  return (await db.execute({ sql: `SELECT id,vendor,status,created_at FROM runs WHERE parent_id=? ORDER BY created_at`, args: [id] })).rows as unknown as
    { id: string; vendor: string; status: Decision; created_at: string }[];
}

export async function reviewRun(id: string, to: "approved" | "rejected", note: string, email: Email) {
  await init();
  const ov: Override = { from: "pending", to, note, at: new Date().toISOString() };
  const res = await db.execute({
    sql: `UPDATE runs SET status=?, summary=?, override=?, email=? WHERE id=? AND status='pending'`,
    args: [to, `${to === "approved" ? "Approved" : "Rejected"} by reviewer: ${note}`, JSON.stringify(ov), JSON.stringify(email), id],
  });
  return res.rowsAffected > 0;
}

export async function resetRuns() { await init(); await db.execute(`DELETE FROM runs`); }

export async function findDuplicates(taxId: string, account: string) {
  await init();
  type Hit = { vendor: string; taxId: string; account: string; by: "tax" | "bank" };
  const hits: Hit[] = [];
  const rows = (await db.execute({
    sql: `SELECT vendor,tax_id,bank_account FROM runs WHERE status='approved' AND (tax_id=? OR bank_account=?)`,
    args: [taxId || "-", account || "-"],
  })).rows.map((r) => ({ vendor: String(r.vendor), taxId: String(r.tax_id), account: String(r.bank_account) }));
  for (const v of [...MASTER, ...rows]) {
    if (taxId && v.taxId === taxId) hits.push({ ...v, by: "tax" });
    if (account && v.account === account) hits.push({ ...v, by: "bank" });
  }
  return hits;
}