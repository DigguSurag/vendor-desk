import RunClient from "@/components/RunClient";
import { getRun } from "@/lib/db";
import { getSamples } from "@/lib/samples";
export const dynamic = "force-dynamic";

export default async function RunPage({ searchParams }: { searchParams: Promise<{ from?: string }> }) {
  const { from } = await searchParams;
  const prev = from ? await getRun(from) : null;
  return (
    <>
      <div className="head"><div>
        <h1>{prev ? "Resubmit vendor" : "New vendor review"}</h1>
        <p className="muted" style={{ margin: "4px 0 0" }}>
          {prev ? `Fix the details for ${prev.vendor} and run the checks again.` : "Upload documents, fill the form, or load a sample. Then watch each stage run."}
        </p>
      </div></div>
      <RunClient key={prev?.id ?? "new"} initial={prev?.submission ?? getSamples()[0].data} fromId={prev?.id} />
    </>
  );
}