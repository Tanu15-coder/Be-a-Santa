import { Link } from "react-router-dom";
import { Empty, Loading, PageHeader, StoredFile, Trouble } from "../../components/ui";
import { useLoad } from "../../components/useLoad";
import { Stitched } from "../../components/winter/Decor";
import { countPhrase } from "../../components/words";
import { backend } from "../../lib/backend";
import { formatRupees } from "../../lib/money";
import { NGO_TYPES } from "../ngo/labels";
import { needName } from "../public/helpers";
import { ClockPanel } from "./ClockPanel";

export function Overview() {
  const { data, error, reload } = useLoad(async () => {
    const [ngos, entries, fund] = await Promise.all([backend.listNgos(), backend.listEntries(), backend.getFundState()]);
    return { ngos, entries, fund };
  });
  if (!data) return error ? <Trouble message={error} onRetry={reload} /> : <Loading />;

  const flagged = data.entries.filter((e) => e.status === "Flagged" && e.proofKey);
  const pending = data.ngos.filter((n) => n.status === "Pending");
  const waiting = flagged.length + pending.length;

  return (
    <>
      <PageHeader title={countPhrase(waiting, "thing needs you", "things need you", "Nothing needs you right now")} />
      {error && <Trouble message={error} onRetry={reload} />}
      <div className="overview">
        <div className="stack">
          {waiting === 0 && <Empty title="All caught up">New photos and registrations will show up here.</Empty>}
          {flagged.length > 0 && (
            <section className="stack" aria-labelledby="flagged">
              <Stitched id="flagged">Photos to check</Stitched>
              {flagged.map((entry) => (
                <article key={entry.id} className="job">
                  <StoredFile fileKey={entry.proofKey!} label="Delivery proof" />
                  <div className="job-words">
                    <h3>{needName(entry)}</h3>
                    <p className="soft">{entry.ngoName}, {formatRupees(entry.amountAskedPaise)}</p>
                    <Link className="button button-small" to="/admin/review">Review photo<span className="sr-only"> for {needName(entry)}</span></Link>
                  </div>
                </article>
              ))}
            </section>
          )}
          {pending.length > 0 && (
            <section className="stack" aria-labelledby="pending">
              <Stitched id="pending">NGOs to approve</Stitched>
              {pending.map((ngo) => (
                <article key={ngo.id} className="job job-plain">
                  <div className="job-words">
                    <h3>{ngo.name}</h3>
                    <p className="soft">{NGO_TYPES[ngo.type]} in {ngo.city}</p>
                    <Link className="button button-small" to="/admin/approvals">Check documents<span className="sr-only"> for {ngo.name}</span></Link>
                  </div>
                </article>
              ))}
            </section>
          )}
        </div>
        <div className="stack">
          <ClockPanel fund={data.fund} title="Demo Clock" onChange={reload} />
          <section className="panel" aria-labelledby="sack">
            <h2 id="sack">Santa Fund</h2>
            <p className="payout-balance">{formatRupees(data.fund.balancePaise)}</p>
            <Link className="button button-quiet" to="/admin/fund">Go to the payout</Link>
          </section>
        </div>
      </div>
    </>
  );
}
