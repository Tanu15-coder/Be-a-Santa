import { useState } from "react";
import { FilePicker, Notice, Ribbon, StatusPill, StoredFile } from "../../components/ui";
import { useAction } from "../../components/useLoad";
import { backend } from "../../lib/backend";
import { describeDeadline, formatDay } from "../../lib/dates";
import { formatPaise } from "../../lib/money";
import type { Entry } from "../../types/models";

export function EntryCard({ entry, today, onChange }: { entry: Entry; today: string; onChange(): Promise<void> }) {
  const collecting = entry.status === "Open" || entry.status === "PartlyFunded";
  return (
    <article className="tag">
      <div className="tag-head">
        <div>
          <h3>
            {entry.quantity > 1 && `${entry.quantity} `}
            {entry.item}
          </h3>
          <p className="tag-meta">
            {entry.kind === "Wish" ? `A wish for ${entry.beneficiaryFirstName}, age ${entry.ageGroup}` : "For everyone in your care"}
            {entry.quantity > 1 && `, ${formatPaise(entry.unitPricePaise)} each`}
          </p>
        </div>
        <StatusPill status={entry.status} />
      </div>
      {entry.status !== "Cancelled" && <Ribbon raisedPaise={entry.amountRaisedPaise} askedPaise={entry.amountAskedPaise} />}
      {entry.status === "Cancelled" && <p>This entry was cancelled. Any gifts moved to the Santa Fund.</p>}
      {!collecting && <NextStep entry={entry} today={today} onChange={onChange} />}
    </article>
  );
}

function NextStep({ entry, today, onChange }: { entry: Entry; today: string; onChange(): Promise<void> }) {
  const { busy, error, run } = useAction();

  if (entry.status === "Funded") {
    return (
      <>
        <p>
          {formatPaise(entry.amountAskedPaise)} has been released to you.
          {entry.orderBy && <> Order by <strong>{formatDay(entry.orderBy)}</strong> ({describeDeadline(entry.orderBy, today).toLowerCase()}).</>}
        </p>
        {error && <Notice tone="bad">{error}</Notice>}
        <div>
          <button
            className="button button-quiet"
            disabled={busy}
            onClick={() => run(async () => { await backend.markOrdered(entry.id); await onChange(); })}
          >
            {busy ? "Saving…" : "Mark as ordered"}
          </button>
        </div>
      </>
    );
  }

  if (entry.status === "Ordered") {
    return (
      <>
        {entry.proofDue && (
          <p>
            Upload delivery proof by <strong>{formatDay(entry.proofDue)}</strong> ({describeDeadline(entry.proofDue, today).toLowerCase()}).
          </p>
        )}
        <ProofUpload entry={entry} onChange={onChange} />
      </>
    );
  }

  if (entry.status === "Flagged") {
    if (entry.proofKey) {
      return (
        <>
          <p>
            {entry.proofCheck === "Manual"
              ? "Videos are checked by an admin. Yours is in the queue."
              : `We couldn't see ${entry.item.toLowerCase()} in this photo, so an admin is checking it. You can upload a clearer one.`}
          </p>
          <StoredFile fileKey={entry.proofKey} label="Delivery proof" />
          <ProofUpload entry={entry} onChange={onChange} />
        </>
      );
    }
    return (
      <>
        <p>Delivery proof is missing or was not accepted. Upload a photo that clearly shows the {entry.item.toLowerCase()}.</p>
        <ProofUpload entry={entry} onChange={onChange} />
      </>
    );
  }

  return entry.proofKey ? <StoredFile fileKey={entry.proofKey} label="Delivery proof" /> : null;
}

function ProofUpload({ entry, onChange }: { entry: Entry; onChange(): Promise<void> }) {
  const [files, setFiles] = useState<File[]>([]);
  const { busy, error, run } = useAction();
  return (
    <>
      <FilePicker label="Photo or video of the delivered item" rule="media" files={files} onChange={setFiles} />
      {error && <Notice tone="bad">{error}</Notice>}
      {files.length > 0 && (
        <div>
          <button
            className="button"
            disabled={busy}
            onClick={() =>
              run(async () => {
                await backend.submitProof(entry.id, await backend.upload(files[0], "proof"));
                setFiles([]);
                await onChange();
              })
            }
          >
            {busy ? "Uploading and checking…" : "Upload proof"}
          </button>
        </div>
      )}
    </>
  );
}
