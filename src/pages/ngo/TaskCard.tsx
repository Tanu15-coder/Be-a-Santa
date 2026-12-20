import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { ProofLabels } from "../../components/ProofLabels";
import { FilePicker, Notice, StatusPill, StoredFile } from "../../components/ui";
import { useAction } from "../../components/useLoad";
import { ItemArt } from "../../components/winter/ItemArt";
import { backend } from "../../lib/backend";
import { daysBetween, describeDeadline, formatDay } from "../../lib/dates";
import type { NgoGift } from "../../lib/gifts";
import { formatRupees } from "../../lib/money";
import type { Entry } from "../../types/models";
import { entryPath, isDelivered, ITEM_TONE, needName } from "../public/helpers";
import { taskDue } from "./labels";

export function TaskCard({ entry, gifts, today, onChecked, onChange }: { entry: Entry; gifts: NgoGift[]; today: string; onChecked(id: string): void; onChange(): Promise<void> }) {
  const due = taskDue(entry);
  const waiting = entry.status === "Funded" || entry.status === "Ordered";
  const left = due ? daysBetween(today, due) : null;
  const givers = [...new Set(gifts.map((g) => (g.donorName === "Santa Fund" ? "the Santa Fund" : g.donorName)))];
  return (
    <article className="task" data-late={waiting && left !== null && left < 0}>
      <div className="task-head">
        <div className={`task-art ${ITEM_TONE[entry.itemKeyword]}`}><ItemArt keyword={entry.itemKeyword} /></div>
        <div className="task-words">
          <h3>{needName(entry)}</h3>
          <p className="soft">
            {entry.kind === "Wish" ? `A wish, age ${entry.ageGroup}` : "For everyone in your care"}, {formatRupees(entry.amountAskedPaise)} released to you
          </p>
          {entry.fundedAt && (
            <p className="soft">
              Fully funded on <span className="nowrap">{formatDay(entry.fundedAt)}</span>
              {givers.length > 0 && ` by ${givers.length > 2 ? `${givers.length} givers` : givers.join(" and ")}`}
            </p>
          )}
        </div>
        {waiting && due ? (
          <p className="task-due">
            <strong>{describeDeadline(due, today)}</strong>
            <span>{entry.status === "Funded" ? "Order by" : "Photo by"} <span className="nowrap">{formatDay(due)}</span></span>
          </p>
        ) : (
          <StatusPill status={entry.status} />
        )}
      </div>
      {entry.status === "Funded" && <MarkOrdered entry={entry} onChange={onChange} />}
      {entry.status === "Ordered" && <ProofUpload entry={entry} onChecked={onChecked} onChange={onChange} />}
      <div className="task-result" aria-live="polite">
        {!waiting && <ProofOutcome entry={entry} />}
      </div>
    </article>
  );
}

function MarkOrdered({ entry, onChange }: { entry: Entry; onChange(): Promise<void> }) {
  const { busy, error, run } = useAction();
  return (
    <>
      <p>Buy it, then mark it as ordered so donors know it's on the way.</p>
      {error && <Notice tone="bad">{error}</Notice>}
      <div>
        <button className="button" disabled={busy} onClick={() => run(async () => { await backend.markOrdered(entry.id); await onChange(); })}>
          {busy ? "Saving…" : "Mark as ordered"}<span className="sr-only">: {needName(entry)}</span>
        </button>
      </div>
    </>
  );
}

function FilePreview({ file }: { file: File }) {
  const image = useRef<HTMLImageElement>(null);
  const video = useRef<HTMLVideoElement>(null);
  useEffect(() => {
    const node = image.current ?? video.current;
    const url = URL.createObjectURL(file);
    if (node) node.src = url;
    return () => URL.revokeObjectURL(url);
  }, [file]);
  return file.type.startsWith("video/") ? (
    <video key="video" ref={video} className="media" controls aria-label="Preview of your video" />
  ) : (
    <img key="image" ref={image} className="media" alt="Preview of your upload" />
  );
}

function ProofUpload({ entry, onChecked, onChange }: { entry: Entry; onChecked(id: string): void; onChange(): Promise<void> }) {
  const [files, setFiles] = useState<File[]>([]);
  const [sent, setSent] = useState<{ file: File; key: string }>();
  const { busy, error, run } = useAction();
  const file = files[0];

  const send = () =>
    run(async () => {
      let key = sent?.file === file ? sent.key : undefined;
      if (!key) {
        key = await backend.upload(file, "proof");
        setSent({ file, key });
      }
      await backend.submitProof(entry.id, key);
      onChecked(entry.id);
      await onChange();
    });

  return (
    <div className="proof-upload">
      <fieldset disabled={busy}>
        <FilePicker label="Photo or video of the delivered item" rule="proof" files={files} onChange={setFiles} />
      </fieldset>
      {file && <FilePreview file={file} />}
      {error && <Notice tone="bad">{error}</Notice>}
      {file && (
        <div>
          <button className="button" disabled={busy} onClick={send}>{busy ? "Uploading and checking…" : error ? "Try again" : "Upload proof"}</button>
        </div>
      )}
    </div>
  );
}

export function ProofOutcome({ entry }: { entry: Entry }) {
  const delivered = isDelivered(entry);
  return (
    <div className="proof-outcome">
      {entry.proofKey && <StoredFile fileKey={entry.proofKey} label="Delivery proof" />}
      <div className="stack">
        {delivered ? (
          <Notice tone="good" title={entry.proofCheck === "Match" ? "It's a match" : "Approved by our team"}>
            Delivered{entry.deliveredAt && <> on <span className="nowrap">{formatDay(entry.deliveredAt)}</span></>}. Donors can see this photo now.
          </Notice>
        ) : (
          <Notice tone="warn" title="An admin is checking it">
            {entry.proofCheck === "Manual"
              ? "This one needs a person to look at it. There's nothing more for you to do."
              : `We couldn't see ${entry.item.toLowerCase()} in this photo. There's nothing more for you to do for now.`}
          </Notice>
        )}
        <ProofLabels entry={entry} />
        {delivered && <p><Link to={entryPath(entry)}>See what donors see</Link></p>}
      </div>
    </div>
  );
}
