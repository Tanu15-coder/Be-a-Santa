import { useEffect, useId, useState, type ReactNode } from "react";
import { backend } from "../lib/backend";
import { formatRupees } from "../lib/money";
import { checkFile, fileAccept, fileHint, type FileRule } from "../lib/rules";
import type { EntryStatus } from "../types/models";

/** tone puts the header on a full-width coloured band, as on the public pages. */
export function PageHeader({ title, children, action, tone, extra }: { title: string; children?: ReactNode; action?: ReactNode; tone?: "gold" | "berry" | "pine"; extra?: ReactNode }) {
  const inner = (
    <>
      <div className="page-header">
        <div>
          <h1>{title}</h1>
          {children && <p>{children}</p>}
        </div>
        {action}
      </div>
      {extra}
    </>
  );
  if (!tone) return <header className="page-header-plain">{inner}</header>;
  return (
    <header className={`page-band page-band-${tone}`}>
      <div className="page-band-inner">{inner}</div>
    </header>
  );
}

export function Loading() {
  return <p className="loading" role="status">Loading…</p>;
}

type Tone = "info" | "good" | "warn" | "bad";

export function Notice({ tone = "info", title, children }: { tone?: Tone; title?: string; children?: ReactNode }) {
  return (
    <div className={`notice notice-${tone}`} role={tone === "bad" ? "alert" : "status"}>
      {title && <strong>{title}</strong>}
      {children && <div>{children}</div>}
    </div>
  );
}

const STATUS_LABEL: Record<EntryStatus, string> = {
  Open: "Open",
  PartlyFunded: "Partly funded",
  Funded: "Fully funded",
  Ordered: "Ordered",
  Delivered: "Delivered",
  Closed: "Closed",
  Flagged: "Flagged",
  Cancelled: "Cancelled",
};

export function StatusPill({ status }: { status: EntryStatus }) {
  return <span className={`pill pill-${status.toLowerCase()}`}>{STATUS_LABEL[status]}</span>;
}

/** Funding progress drawn as a ribbon; the bow ties itself when the entry is fully funded. */
export function Ribbon({ raisedPaise, askedPaise }: { raisedPaise: number; askedPaise: number }) {
  const percent = askedPaise > 0 ? Math.min(100, Math.floor((raisedPaise / askedPaise) * 100)) : 0;
  return (
    <div className="ribbon-wrap">
      <div
        className="ribbon"
        role="progressbar"
        aria-label="Funding"
        aria-valuenow={percent}
        aria-valuemin={0}
        aria-valuemax={100}
        data-full={percent === 100}
      >
        <span style={{ width: `${percent}%` }} />
      </div>
      <p>
        <strong>{formatRupees(raisedPaise)}</strong> of {formatRupees(askedPaise)}
      </p>
    </div>
  );
}

export function Field({
  label, hint, error, children,
}: {
  label: string;
  hint?: ReactNode;
  error?: string | null;
  children: (props: { id: string; "aria-describedby": string | undefined; "aria-invalid": boolean }) => ReactNode;
}) {
  const id = useId();
  const note = error || hint ? `${id}-note` : undefined;
  return (
    <div className="field">
      <label htmlFor={id}>{label}</label>
      {children({ id, "aria-describedby": note, "aria-invalid": Boolean(error) })}
      {note && (
        <p id={note} className={error ? "field-error" : "field-hint"}>
          {error || hint}
        </p>
      )}
    </div>
  );
}

/** Picks files and checks their size and type. Uploading happens when the form is saved. */
export function FilePicker({
  label, rule, files, onChange, multiple = false, error,
}: {
  label: string;
  rule: FileRule;
  files: File[];
  onChange(files: File[]): void;
  multiple?: boolean;
  error?: string | null;
}) {
  const [problem, setProblem] = useState<string | null>(null);
  return (
    <Field label={label} hint={fileHint(rule)} error={problem ?? error}>
      {(props) => (
        <>
          <input
            {...props}
            type="file"
            accept={fileAccept(rule)}
            multiple={multiple}
            onChange={(event) => {
              const picked = Array.from(event.target.files ?? []);
              event.target.value = "";
              if (!picked.length) return;
              const bad = picked.map((f) => checkFile(f, rule)).find(Boolean) ?? null;
              setProblem(bad);
              if (!bad) onChange(multiple ? [...files, ...picked] : picked);
            }}
          />
          {files.length > 0 && (
            <ul className="file-list">
              {files.map((file, index) => (
                <li key={`${file.name}-${index}`}>
                  {file.name}
                  <button type="button" className="link" onClick={() => onChange(files.filter((_, i) => i !== index))}>
                    Remove<span className="sr-only"> {file.name}</span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </>
      )}
    </Field>
  );
}

/** Shows a stored photo or video, or a link for other files. */
export function StoredFile({ fileKey, label }: { fileKey: string; label: string }) {
  const [url, setUrl] = useState<string | null>();
  useEffect(() => {
    let current = true;
    backend.fileUrl(fileKey).then(
      (next) => current && setUrl(next),
      () => current && setUrl(null),
    );
    return () => {
      current = false;
    };
  }, [fileKey]);

  if (url === undefined) return <p className="media-missing">Loading file…</p>;
  if (url === null) return <p className="media-missing">{label}: preview not available</p>;
  if (/\.(jpe?g|png|webp)$/i.test(fileKey)) return <img className="media" src={url} alt={label} />;
  if (/\.mp4$/i.test(fileKey)) return <video className="media" src={url} controls aria-label={label} />;
  return (
    <a href={url} target="_blank" rel="noreferrer">
      Open {label.toLowerCase()}
    </a>
  );
}
