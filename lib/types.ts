export type CheckStatus = "pass" | "warn" | "fail" | "block";
export interface Check { id: string; label: string; status: CheckStatus; detail: string; ask?: string }
export interface StageResult { stage: string; checks: Check[]; ms: number }
export interface Submission {
  legalName: string; country: string; taxId: string; contactEmail: string; website?: string;
  bankAccountHolder: string; bankAccountNumber: string; bankCode?: string;
  documents: { type: string; nameOnDocument?: string }[];
}
export type Decision = "approved" | "pending" | "rejected";
export interface Email { subject: string; body: string; internal?: string }
export interface Override { from: Decision; to: Decision; note: string; at: string }
export const STAGE_NAMES = ["Completeness", "Format validation", "Cross-reference", "Risk screening"];
