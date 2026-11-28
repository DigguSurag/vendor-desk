import type { Submission } from "./types";
const r4 = () => String(1000 + Math.floor(Math.random() * 9000));
const docs = (n: string, skip: string[] = []) =>
  ["incorporation_certificate", "tax_certificate", "bank_letter"].filter((t) => !skip.includes(t)).map((type) => ({ type, nameOnDocument: n }));
const mk = (name: string, o: Partial<Submission> = {}): Submission => ({
  legalName: name, country: "IN", taxId: `29ABCDE${r4()}F1Z5`, contactEmail: "accounts@vendor.example",
  bankAccountHolder: name.toUpperCase(), bankAccountNumber: `5020${r4()}${r4()}`, bankCode: "HDFC0001234", documents: docs(name), ...o,
});
export const getSamples = (): { label: string; expect: string; data: Submission }[] => [
  { label: "Happy path", expect: "approved", data: mk("Northwind Components Pvt Ltd", { bankAccountHolder: "NORTHWIND COMPONENTS PRIVATE LIMITED" }) },
  { label: "Incomplete form", expect: "pending", data: mk("Apex Fasteners Pvt Ltd", { taxId: "", documents: docs("Apex Fasteners Pvt Ltd", ["bank_letter"]) }) },
  { label: "Wrong tax ID for country", expect: "pending", data: mk("Lakeview Textiles Pvt Ltd", { taxId: "12-3456789" }) },
  { label: "Bank name mismatch", expect: "pending", data: mk("Orion Packaging Pvt Ltd", { bankAccountHolder: "RAJESH KUMAR TRADERS" }) },
  { label: "Duplicate bank account", expect: "rejected", data: mk("Zenith Logistics Pvt Ltd", { bankAccountNumber: "123456789012" }) },
  { label: "Sanctions hit", expect: "rejected", data: mk("Black Orchid Trading LLC", { country: "US", taxId: "47-1234567", bankCode: "021000021", bankAccountNumber: "00123456789" }) },
];
