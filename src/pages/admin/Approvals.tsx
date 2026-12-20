import { Loading, Notice, PageHeader, StoredFile } from "../../components/ui";
import { useAction, useLoad } from "../../components/useLoad";
import { backend } from "../../lib/backend";
import type { Ngo, NgoStatus } from "../../types/models";
import { NGO_TYPES } from "../ngo/labels";
import { DocCheckPanel } from "./DocCheckPanel";

export function Approvals() {
  const { data: ngos, error, reload } = useLoad(backend.listNgos);
  if (!ngos) return error ? <Notice tone="bad">{error}</Notice> : <Loading />;

  const pending = ngos.filter((n) => n.status === "Pending");
  const others = ngos.filter((n) => n.status !== "Pending");
  return (
    <div className="stack">
      <PageHeader title="NGO approvals">
        Textract reads each NGO's documents and compares them with what they typed. Check the flags and the Darpan ID,
        then approve. Approved NGOs can post right away.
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

function careSummary(ngo: Ngo): string {
  const parts = [
    ngo.childrenCount && `${ngo.childrenCount} ${ngo.childrenCount === 1 ? "child" : "children"}`,
    ngo.elderlyCount && `${ngo.elderlyCount} older ${ngo.elderlyCount === 1 ? "person" : "people"}`,
    ngo.otherCount && `${ngo.otherCount} others`,
  ].filter(Boolean);
  return parts.join(", ") || "Not given";
}

function PendingNgo({ ngo, onChange }: { ngo: Ngo; onChange(): Promise<void> }) {
  const { busy, error, run } = useAction();
  const decide = (status: NgoStatus) => run(async () => { await backend.setNgoStatus(ngo.id, status); await onChange(); });
  return (
    <article className="panel">
      <div>
        <h3>{ngo.name}</h3>
        <p className="soft">{NGO_TYPES[ngo.type]} in {ngo.city}</p>
      </div>
      <p>{ngo.about}</p>
      <dl className="facts">
        <dt>Registration</dt><dd>{ngo.regNumber}</dd>
        <dt>Darpan ID</dt><dd>{ngo.darpanId ?? "Not given"}</dd>
        <dt>PAN</dt><dd>{ngo.pan ?? "Not given"}</dd>
        <dt>Phone</dt><dd>{ngo.contactPhone}</dd>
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
      <DocCheckPanel ngo={ngo} onChange={onChange} />
      {error && <Notice tone="bad">{error}</Notice>}
      <div className="row">
        <button className="button" disabled={busy} onClick={() => decide("Approved")}>Approve</button>
        <button
          className="button button-quiet"
          disabled={busy}
          onClick={() => window.confirm(`Reject ${ngo.name}? They won't be able to post.`) && void decide("Rejected")}
        >
          Reject
        </button>
      </div>
    </article>
  );
}

function NgoRow({ ngo, onChange }: { ngo: Ngo; onChange(): Promise<void> }) {
  const { busy, error, run } = useAction();
  const blocked = ngo.status !== "Approved";
  const next: NgoStatus = blocked ? "Approved" : "Suspended";
  return (
    <article className="panel panel-row">
      <div>
        <h3>{ngo.name}</h3>
        <p className="soft">{NGO_TYPES[ngo.type]} in {ngo.city}. {ngo.demandsCompleted} of {ngo.demandsTotal} demands completed.</p>
        {error && <p className="field-error" role="alert">{error}</p>}
      </div>
      <div className="row">
        <span className={`pill pill-${ngo.status.toLowerCase()}`}>{ngo.status}</span>
        <button
          className="link"
          disabled={busy}
          onClick={() => {
            if (!blocked && !window.confirm(`Suspend ${ngo.name}? They won't be able to post until you restore them.`)) return;
            void run(async () => { await backend.setNgoStatus(ngo.id, next); await onChange(); });
          }}
        >
          {!blocked ? "Suspend" : ngo.status === "Rejected" ? "Approve" : "Restore"}<span className="sr-only"> {ngo.name}</span>
        </button>
      </div>
    </article>
  );
}
