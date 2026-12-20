import { useState } from "react";
import { ProofLabels } from "../../components/ProofLabels";
import { Empty, Loading, Notice, PageHeader, StoredFile, Trouble } from "../../components/ui";
import { useAction, useLoad } from "../../components/useLoad";
import { countPhrase } from "../../components/words";
import { backend } from "../../lib/backend";
import { formatRupees } from "../../lib/money";
import type { Entry } from "../../types/models";
import { needName } from "../public/helpers";

export function Review() {
  const { data, error, reload } = useLoad(backend.listEntries);
  const [approved, setApproved] = useState<string>();
  if (!data) return error ? <Trouble message={error} onRetry={reload} /> : <Loading />;

  const flagged = data.filter((e) => e.status === "Flagged" && e.proofKey);
  return (
    <>
      <PageHeader title={countPhrase(flagged.length, "photo needs your eyes", "photos need your eyes", "No photos to check")}>
        The photo check only raises a flag. You make the decision.
      </PageHeader>
      {error && <Trouble message={error} onRetry={reload} />}
      {approved && <Notice tone="good" title={`${approved}: approved`}>It's marked as delivered, and donors can see the photo.</Notice>}
      {flagged.map((e) => <ProofReview key={e.id} entry={e} onChange={reload} onApproved={() => setApproved(needName(e))} />)}
      {flagged.length === 0 && <Empty title="All caught up">A photo lands here when the check can't match it.</Empty>}
    </>
  );
}

function ProofReview({ entry, onChange, onApproved }: { entry: Entry; onChange(): Promise<void>; onApproved(): void }) {
  const { busy, error, run } = useAction();
  const [kept, setKept] = useState(false);
  const decide = (approve: boolean) =>
    run(async () => {
      await backend.reviewProof(entry.id, approve);
      setKept(!approve);
      if (approve) onApproved();
      await onChange();
    });
  return (
    <article className="review">
      <StoredFile fileKey={entry.proofKey!} label={`Delivery proof for ${needName(entry)}`} />
      <div className="stack">
        <div>
          <h2>{needName(entry)}</h2>
          <p className="soft">{entry.ngoName}, {formatRupees(entry.amountAskedPaise)}</p>
        </div>
        {entry.proofCheck === "Manual" && <p>This one always needs a person to check it.</p>}
        <ProofLabels entry={entry} />
        {error && <Notice tone="bad">{error}</Notice>}
        {kept && <Notice tone="warn">Kept as flagged. You can still approve it later.</Notice>}
        <div className="row">
          <button type="button" className="button" disabled={busy} onClick={() => decide(true)}>Approve photo</button>
          <button type="button" className="button button-quiet" disabled={busy} onClick={() => decide(false)}>Keep flagged</button>
        </div>
      </div>
    </article>
  );
}
