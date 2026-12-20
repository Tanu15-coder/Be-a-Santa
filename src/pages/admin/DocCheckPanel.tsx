import { Notice } from "../../components/ui";
import { useAction } from "../../components/useLoad";
import { backend } from "../../lib/backend";
import type { DocFieldName, DocFieldResult } from "../../lib/docCheck";
import type { Ngo } from "../../types/models";

const FIELD_LABEL: Record<DocFieldName, string> = {
  Name: "Name",
  Registration: "Registration number",
  PAN: "PAN",
  Darpan: "NGO Darpan ID",
  Validity: "Certificate validity",
};

const RESULT: Record<DocFieldResult, { label: string; pill: string }> = {
  Match: { label: "Matches", pill: "pill-approved" },
  Mismatch: { label: "Doesn't match", pill: "pill-rejected" },
  NotFound: { label: "Not found", pill: "pill-pending" },
  NotGiven: { label: "Not typed", pill: "" },
};

const left = { textAlign: "left" } as const;
const DARPAN_SEARCH = "https://ngodarpan.gov.in/";

/** Textract's reading of the documents next to what the NGO typed. The admin still decides. */
export function DocCheckPanel({ ngo, onChange }: { ngo: Ngo; onChange(): Promise<void> }) {
  const { busy, error, run } = useAction();
  const check = ngo.docCheck;
  const rerun = () => run(async () => { await backend.checkNgoDocuments(ngo.id); await onChange(); });

  return (
    <section className="stack">
      <h4>Automatic document check (Amazon Textract)</h4>
      {!check ? (
        <p className="soft">Not checked yet.</p>
      ) : check.status === "Unreadable" ? (
        <Notice tone="warn">Textract couldn't read any text from the documents. Open them and check by hand.</Notice>
      ) : (
        <>
          <Notice tone={check.status === "Clear" ? "good" : "warn"}>
            {check.status === "Clear"
              ? "Everything they typed was found in their documents."
              : "Some details differ or are missing. Look at the documents before approving."}
          </Notice>
          <table>
            <thead>
              <tr>{["Detail", "They typed", "Textract found", "Result"].map((h) => <th key={h} scope="col" style={left}>{h}</th>)}</tr>
            </thead>
            <tbody>
              {check.fields.map((f) => (
                <tr key={f.field}>
                  <th scope="row" style={left}>{FIELD_LABEL[f.field]}</th>
                  <td>{f.typed ?? "–"}</td>
                  <td>{f.found ?? "–"}</td>
                  <td>
                    <span className={`pill ${RESULT[f.result].pill}`}>{RESULT[f.result].label}</span>
                    {f.note && <span className="soft"> {f.note}</span>}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {check.dates.length > 0 && <p className="soft">Dates in the documents: {check.dates.join(", ")}</p>}
        </>
      )}
      {check && (
        <p className="soft">
          Read {check.docsRead} document{check.docsRead === 1 ? "" : "s"}
          {check.docsFailed ? `, ${check.docsFailed} couldn't be read (only JPEG, PNG and one-page PDF)` : ""}, on{" "}
          {new Date(check.checkedAt).toLocaleString("en-IN", { timeZone: "Asia/Kolkata" })}.
        </p>
      )}
      <p>
        {ngo.darpanId ? <>Darpan ID <strong>{ngo.darpanId}</strong>: </> : "No Darpan ID was given. "}
        <a href={DARPAN_SEARCH} target="_blank" rel="noreferrer">Look it up on NGO Darpan</a> to confirm the NGO is registered with the government.
      </p>
      {error && <Notice tone="bad">{error}</Notice>}
      <div className="row">
        <button className="button button-quiet" disabled={busy} onClick={() => void rerun()}>
          {busy ? "Checking…" : check ? "Check documents again" : "Check documents now"}
        </button>
      </div>
    </section>
  );
}
