import { useState } from "react";
import { Loading, Notice, PageHeader, StoredFile, Trouble } from "../../components/ui";
import { useAction, useLoad } from "../../components/useLoad";
import { ConfirmDialog } from "../../components/winter/ConfirmDialog";
import { Stitched } from "../../components/winter/Decor";
import { countPhrase } from "../../components/words";
import { backend } from "../../lib/backend";
import type { Ngo, NgoStatus } from "../../types/models";
import { NGO_TYPES } from "../ngo/labels";
import { DocCheckPanel } from "./DocCheckPanel";

export function Approvals() {
  const { data: ngos, error, reload } = useLoad(backend.listNgos);
  if (!ngos) return error ? <Trouble message={error} onRetry={reload} /> : <Loading />;

  const pending = ngos.filter((n) => n.status === "Pending");
  const others = ngos.filter((n) => n.status !== "Pending");
  return (
    <>
      <PageHeader title={countPhrase(pending.length, "NGO is waiting", "NGOs are waiting", "No NGOs are waiting")}>
        Textract reads each NGO's documents and compares them with what they typed. Check the flags and the Darpan ID,
        then approve. Approved NGOs can post right away.
      </PageHeader>
      {error && <Trouble message={error} onRetry={reload} />}
      {pending.map((ngo) => <PendingNgo key={ngo.id} ngo={ngo} onChange={reload} />)}
      <section className="stack" aria-labelledby="registered">
        <Stitched id="registered">Registered NGOs</Stitched>
        {others.length ? others.map((ngo) => <NgoRow key={ngo.id} ngo={ngo} onChange={reload} />) : <p className="soft">None yet.</p>}
      </section>
    </>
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
  const [asking, setAsking] = useState(false);
  const decide = (status: NgoStatus) => run(async () => { await backend.setNgoStatus(ngo.id, status); await onChange(); });
  return (
    <article className="panel">
      <div>
        <h2>{ngo.name}</h2>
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
      <h3>Documents</h3>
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
          onClick={() => setAsking(true)}
        >
          Reject
        </button>
      </div>
      {asking && (
        <ConfirmDialog title={`Reject ${ngo.name}?`} confirmLabel="Reject" onConfirm={() => void decide("Rejected")} onClose={() => setAsking(false)}>
          <p>They won't be able to post. You can approve them later.</p>
        </ConfirmDialog>
      )}
    </article>
  );
}

function NgoRow({ ngo, onChange }: { ngo: Ngo; onChange(): Promise<void> }) {
  const { busy, error, run } = useAction();
  const [asking, setAsking] = useState(false);
  const blocked = ngo.status !== "Approved";
  const next: NgoStatus = blocked ? "Approved" : "Suspended";
  const change = () => run(async () => { await backend.setNgoStatus(ngo.id, next); await onChange(); });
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
          onClick={() => (blocked ? void change() : setAsking(true))}
        >
          {!blocked ? "Suspend" : ngo.status === "Rejected" ? "Approve" : "Restore"}<span className="sr-only"> {ngo.name}</span>
        </button>
      </div>
      {asking && (
        <ConfirmDialog title={`Suspend ${ngo.name}?`} confirmLabel="Suspend" onConfirm={() => void change()} onClose={() => setAsking(false)}>
          <p>They won't be able to post until you restore them.</p>
        </ConfirmDialog>
      )}
    </article>
  );
}
