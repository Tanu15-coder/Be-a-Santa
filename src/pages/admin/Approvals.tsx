import { Loading, Notice, PageHeader, StoredFile } from "../../components/ui";
import { useAction, useLoad } from "../../components/useLoad";
import { backend } from "../../lib/backend";
import type { Ngo, NgoStatus } from "../../types/models";
import { NGO_TYPES } from "../ngo/labels";

export function Approvals() {
  const { data: ngos, error, reload } = useLoad(backend.listNgos);
  if (!ngos) return error ? <Notice tone="bad">{error}</Notice> : <Loading />;

  const pending = ngos.filter((n) => n.status === "Pending");
  const others = ngos.filter((n) => n.status !== "Pending");
  return (
    <div className="stack">
      <PageHeader title="NGO approvals">
        Check that the documents match the name and city before you approve. Approved NGOs can post right away.
      </PageHeader>
      {error && <Notice tone="bad">{error}</Notice>}
      <section className="stack">
        <h2>Waiting for approval ({pending.length})</h2>
        {pending.length ? (
          pending.map((ngo) => <PendingNgo key={ngo.id} ngo={ngo} onChange={reload} />)
        ) : (
          <p className="soft">No registrations are waiting.</p>
        )}
      </section>
      <section className="stack">
        <h2>Registered NGOs</h2>
        {others.length ? others.map((ngo) => <NgoRow key={ngo.id} ngo={ngo} onChange={reload} />) : <p className="soft">None yet.</p>}
      </section>
    </div>
  );
}

function careSummary({ beneficiaryCounts: c }: Ngo): string {
  const parts = [
    c.children && `${c.children} ${c.children === 1 ? "child" : "children"}`,
    c.adults && `${c.adults} ${c.adults === 1 ? "adult" : "adults"}`,
    c.elderly && `${c.elderly} older ${c.elderly === 1 ? "person" : "people"}`,
  ].filter(Boolean);
  return parts.join(", ") || "Not given";
}

function PendingNgo({ ngo, onChange }: { ngo: Ngo; onChange(): Promise<void> }) {
  const { busy, error, run } = useAction();
  return (
    <article className="panel">
      <div>
        <h3>{ngo.name}</h3>
        <p className="soft">{NGO_TYPES[ngo.type]} in {ngo.city}</p>
      </div>
      <p>{ngo.description}</p>
      <dl className="facts">
        <dt>Address</dt><dd>{ngo.address}</dd>
        <dt>In their care</dt><dd>{careSummary(ngo)}</dd>
        <dt>80G status</dt><dd>{ngo.has80G ? "Yes, check the certificate" : "No"}</dd>
      </dl>
      <h4>Documents</h4>
      {ngo.docKeys.length ? (
        ngo.docKeys.map((key, i) => <StoredFile key={key} fileKey={key} label={`Document ${i + 1}`} />)
      ) : (
        <p className="soft">No documents were added.</p>
      )}
      {ngo.introMediaKeys.map((key, i) => <StoredFile key={key} fileKey={key} label={`Intro ${i + 1}`} />)}
      {error && <Notice tone="bad">{error}</Notice>}
      <div>
        <button
          className="button"
          disabled={busy}
          onClick={() => run(async () => { await backend.setNgoStatus(ngo.id, "Approved"); await onChange(); })}
        >
          {busy ? "Approving…" : "Approve"}
        </button>
      </div>
    </article>
  );
}

function NgoRow({ ngo, onChange }: { ngo: Ngo; onChange(): Promise<void> }) {
  const { busy, error, run } = useAction();
  const suspended = ngo.status === "Suspended";
  const next: NgoStatus = suspended ? "Approved" : "Suspended";
  return (
    <article className="panel panel-row">
      <div>
        <h3>{ngo.name}</h3>
        <p className="soft">{NGO_TYPES[ngo.type]} in {ngo.city}. {ngo.demandsCompleted} of {ngo.demandsTotal} demands completed.</p>
        {error && <p className="field-error" role="alert">{error}</p>}
      </div>
      <div className="row">
        <span className={`pill pill-${ngo.status.toLowerCase()}`}>{ngo.status}</span>
        {ngo.proofOverdue && <span className="pill pill-overdue">Proof overdue</span>}
        <button
          className="link"
          disabled={busy}
          onClick={() => {
            if (!suspended && !window.confirm(`Suspend ${ngo.name}? They won't be able to post until you restore them.`)) return;
            void run(async () => { await backend.setNgoStatus(ngo.id, next); await onChange(); });
          }}
        >
          {suspended ? "Restore" : "Suspend"}<span className="sr-only"> {ngo.name}</span>
        </button>
      </div>
    </article>
  );
}
