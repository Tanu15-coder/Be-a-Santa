import { useState } from "react";
import { Loading, Notice, PageHeader, StoredFile } from "../../components/ui";
import { useAction, useLoad } from "../../components/useLoad";
import { backend } from "../../lib/backend";
import { formatRupees } from "../../lib/money";
import type { Entry } from "../../types/models";

export function Review() {
  const { data, error, reload } = useLoad(backend.listEntries);
  if (!data) return error ? <Notice tone="bad">{error}</Notice> : <Loading />;

  const flagged = data.filter((e) => e.status === "Flagged" && e.proofKey);
  return (
    <div className="stack">
      <PageHeader title="Proof review">The photo check only raises a flag. You make the decision.</PageHeader>
      {error && <Notice tone="bad">{error}</Notice>}
      {flagged.length ? (
        flagged.map((e) => <ProofReview key={e.id} entry={e} onChange={reload} />)
      ) : (
        <p className="soft">No proof is waiting.</p>
      )}
    </div>
  );
}

function ProofReview({ entry, onChange }: { entry: Entry; onChange(): Promise<void> }) {
  const { busy, error, run } = useAction();
  const [kept, setKept] = useState(false);
  const decide = (approve: boolean) =>
    run(async () => {
      await backend.reviewProof(entry.id, approve);
      setKept(!approve);
      await onChange();
    });
  const labels = entry.proofLabels ?? [];
  return (
    <article className="panel split">
      <StoredFile fileKey={entry.proofKey!} label="Delivery proof" />
      <div className="stack">
        <div>
          <h2>{entry.quantity > 1 && `${entry.quantity} `}{entry.item}</h2>
          <p className="soft">{entry.ngoName}, {formatRupees(entry.amountAskedPaise)}</p>
        </div>
        {entry.proofCheck === "Manual" && <p>This one always needs a person to check it.</p>}
        {(entry.proofCheck !== "Manual" || labels.length > 0) && (
          <div>
            <p>Amazon Rekognition looked for <strong>{entry.itemKeyword}</strong> and saw:</p>
            <ul className="labels">
              {labels.length ? labels.map((l) => <li key={l}>{l}</li>) : <li>Nothing it recognized</li>}
            </ul>
          </div>
        )}
        {error && <Notice tone="bad">{error}</Notice>}
        {kept && <Notice tone="warn">Kept as flagged. You can still approve it later.</Notice>}
        <div className="row">
          <button className="button" disabled={busy} onClick={() => decide(true)}>Approve</button>
          <button className="button button-quiet" disabled={busy} onClick={() => decide(false)}>Keep flagged</button>
        </div>
      </div>
    </article>
  );
}
