import { Loading, Notice, PageHeader, Ribbon, StatusPill, StoredFile } from "../../components/ui";
import { useAction, useLoad } from "../../components/useLoad";
import { backend } from "../../lib/backend";
import { formatDay } from "../../lib/dates";
import { formatPaise } from "../../lib/money";
import type { Entry, Ngo } from "../../types/models";

async function loadReview() {
  const [ngos, entries] = await Promise.all([backend.listNgos(), backend.listEntries()]);
  return { ngos, entries };
}

export function Review() {
  const { data, error, reload } = useLoad(loadReview);
  if (!data) return error ? <Notice tone="bad">{error}</Notice> : <Loading />;

  const nameOf = (e: Entry) => data.ngos.find((n) => n.id === e.ngoId)?.name ?? "Unknown NGO";
  const flagged = data.entries.filter((e) => e.status === "Flagged");
  const proofs = flagged.filter((e) => e.proofKey);
  const missing = flagged.filter((e) => !e.proofKey);
  const overdue = data.ngos.filter((n) => n.proofOverdue);
  const prices = data.entries
    .filter((e) => e.status === "Open" || e.status === "PartlyFunded")
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));

  return (
    <div className="stack">
      <PageHeader title="Review">Automatic checks only raise a flag. You make the decision.</PageHeader>
      {error && <Notice tone="bad">{error}</Notice>}

      <section className="stack">
        <h2>Delivery proof to check ({proofs.length})</h2>
        {proofs.length ? (
          proofs.map((e) => <ProofReview key={e.id} entry={e} ngoName={nameOf(e)} onChange={reload} />)
        ) : (
          <p className="soft">No proof is waiting.</p>
        )}
        {missing.map((e) => (
          <Notice key={e.id} tone="warn">
            {nameOf(e)} has no accepted proof for {e.item.toLowerCase()}
            {e.proofDue && `, due ${formatDay(e.proofDue)}`}. They have been asked to upload it.
          </Notice>
        ))}
      </section>

      {overdue.length > 0 && (
        <section className="stack">
          <h2>NGOs blocked from posting</h2>
          {overdue.map((n) => (
            <OverdueNgo key={n.id} ngo={n} open={flagged.filter((e) => e.ngoId === n.id).length} onChange={reload} />
          ))}
        </section>
      )}

      <section className="stack">
        <h2>Prices to check ({prices.length})</h2>
        {prices.length ? (
          prices.map((e) => <PriceReview key={e.id} entry={e} ngoName={nameOf(e)} onChange={reload} />)
        ) : (
          <p className="soft">No entries are open.</p>
        )}
      </section>
    </div>
  );
}

function ProofReview({ entry, ngoName, onChange }: { entry: Entry; ngoName: string; onChange(): Promise<void> }) {
  const { busy, error, run } = useAction();
  const decide = (approve: boolean) => run(async () => { await backend.reviewProof(entry.id, approve); await onChange(); });
  const labels = entry.proofLabels ?? [];
  return (
    <article className="panel split">
      <StoredFile fileKey={entry.proofKey!} label="Delivery proof" />
      <div className="stack">
        <div>
          <h3>{entry.quantity > 1 && `${entry.quantity} `}{entry.item}</h3>
          <p className="soft">{ngoName}, {formatPaise(entry.amountAskedPaise)}</p>
        </div>
        {entry.proofCheck === "Manual" ? (
          <p>This is a video, so it was not checked automatically.</p>
        ) : (
          <div>
            <p>Amazon Rekognition looked for <strong>{entry.itemType}</strong> and saw:</p>
            <ul className="labels">
              {labels.length ? labels.map((l) => <li key={l} data-match={l === entry.itemType}>{l}</li>) : <li>Nothing it recognized</li>}
            </ul>
          </div>
        )}
        {error && <Notice tone="bad">{error}</Notice>}
        <div className="row">
          <button className="button" disabled={busy} onClick={() => decide(true)}>Accept proof</button>
          <button className="button button-quiet" disabled={busy} onClick={() => decide(false)}>Ask for new proof</button>
        </div>
      </div>
    </article>
  );
}

function OverdueNgo({ ngo, open, onChange }: { ngo: Ngo; open: number; onChange(): Promise<void> }) {
  const { busy, error, run } = useAction();
  return (
    <article className="panel panel-row">
      <div>
        <h3>{ngo.name}</h3>
        <p className="soft">
          {open ? `${open} flagged ${open === 1 ? "entry" : "entries"} still open.` : "Every flagged entry is resolved."}
        </p>
        {error && <p className="field-error" role="alert">{error}</p>}
      </div>
      <button
        className="button button-quiet"
        disabled={busy}
        onClick={() => run(async () => { await backend.clearProofOverdue(ngo.id); await onChange(); })}
      >
        Let them post again
      </button>
    </article>
  );
}

function PriceReview({ entry, ngoName, onChange }: { entry: Entry; ngoName: string; onChange(): Promise<void> }) {
  const { busy, error, run } = useAction();
  const aboveMrp = entry.unitPricePaise > entry.mrpPaise;
  return (
    <article className="panel">
      <div className="tag-head">
        <div>
          <h3>{entry.quantity > 1 && `${entry.quantity} `}{entry.item}</h3>
          <p className="soft">{ngoName}, posted {formatDay(entry.createdAt)}</p>
        </div>
        <StatusPill status={entry.status} />
      </div>
      <p>
        Asking <strong>{formatPaise(entry.unitPricePaise)}</strong> each. MRP is {formatPaise(entry.mrpPaise)}.{" "}
        {aboveMrp && <strong className="field-error">The price is above the MRP.</strong>}
      </p>
      {entry.priceLink && <p><a href={entry.priceLink} target="_blank" rel="noreferrer">Open the product page</a></p>}
      {entry.billKey && <StoredFile fileKey={entry.billKey} label="Bill" />}
      <Ribbon raisedPaise={entry.amountRaisedPaise} askedPaise={entry.amountAskedPaise} />
      {error && <Notice tone="bad">{error}</Notice>}
      <div>
        <button
          className="link"
          disabled={busy}
          onClick={() => {
            const moved = entry.amountRaisedPaise ? ` The ${formatPaise(entry.amountRaisedPaise)} already given moves to the Santa Fund.` : "";
            if (!window.confirm(`Reject ${entry.item}? This cancels it for good.${moved}`)) return;
            void run(async () => { await backend.rejectEntry(entry.id); await onChange(); });
          }}
        >
          Reject this entry<span className="sr-only">: {entry.item}</span>
        </button>
      </div>
    </article>
  );
}
