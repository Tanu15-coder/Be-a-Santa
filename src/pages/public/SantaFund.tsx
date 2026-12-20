import { Link } from "react-router-dom";
import { PayoutRoute } from "../../components/PayoutRoute";
import { Loading, Trouble } from "../../components/ui";
import { useLoad } from "../../components/useLoad";
import { CountUp, Hero, Speech, Stitched } from "../../components/winter/Decor";
import { Santa } from "../../components/winter/Santa";
import { countPhrase } from "../../components/words";
import { backend, type FundLedgerRow } from "../../lib/backend";
import { currentDay, formatDay } from "../../lib/dates";
import { formatRupees } from "../../lib/money";
import { planPayout } from "../../lib/payout";
import { GivePanel } from "./parts";

function LedgerList({ rows }: { rows: FundLedgerRow[] }) {
  return (
    <ul className="pub-list">
      {rows.map((r) => (
        <li key={r.id}>
          <span>{r.entryId ? <Link to={`/needs/${r.entryId}`}>{r.note ?? "A need"}</Link> : (r.note ?? "A gift")}</span>
          <strong>{formatRupees(r.amountPaise)}</strong>
          <span className="soft nowrap">{formatDay(r.day)}</span>
        </li>
      ))}
    </ul>
  );
}

export function SantaFund() {
  const { data, error, reload } = useLoad(async () => {
    const [fund, ledger, entries, ngos] = await Promise.all([
      backend.getFundState(),
      backend.listFundLedger(),
      backend.listPublicEntries(),
      backend.listApprovedNgos(),
    ]);
    return { fund, ledger, entries, ngos };
  });
  const payouts = data?.ledger.filter((r) => r.type === "Payout").slice(0, 8) ?? [];
  const gifts = data?.ledger.filter((r) => r.type === "In").slice(0, 5) ?? [];
  const plan = data && planPayout(data.entries, data.ngos, data.fund.balancePaise, currentDay(data.fund));

  return (
    <>
      <Hero
        tone="night"
        snow
        kicker="The Santa Fund"
        title="Can't choose? Fill Santa's sack"
        art={<><Speech>I start with whoever has been helped least</Speech><Santa pose="sack" /></>}
      >
        <p>Every night at 12:05 AM the fund goes down the <Link to="/leaderboard">leaderboard</Link> and pays in full for each need it can cover.</p>
        {data && (
          <p className="fund-balance">
            <strong><CountUp paise={data.fund.balancePaise} /></strong>
            <span>
              in the sack now. Next payout at 12:05 AM.
              {data.fund.lastPayoutDay && <> Last one: <span className="nowrap">{formatDay(data.fund.lastPayoutDay)}</span>.</>}
            </span>
          </p>
        )}
      </Hero>

      {error && <Trouble message={error} onRetry={reload} />}
      {!data && !error && <Loading />}

      <div className="pub-entry">
        <div className="pub-entry-main">
          {plan && (
            <section className="panel-plain" aria-labelledby="preview">
              <Stitched id="preview">If the fund paid out right now</Stitched>
              {plan.funded.length + plan.skipped.length === 0 ? (
                <p>No NGO need is waiting, so the money would stay in the sack.</p>
              ) : (
                <>
                  <p>
                    <span className="preview-label">Preview</span>{" "}
                    {countPhrase(plan.funded.length, "need would be paid for", "needs would be paid for", "No need fits the balance yet")}, with{" "}
                    <b>{formatRupees(plan.balanceAfterPaise)}</b> left over. New gifts and needs can change the real list.
                  </p>
                  <PayoutRoute funded={plan.funded} skipped={plan.skipped} startPaise={data.fund.balancePaise} />
                </>
              )}
            </section>
          )}

          {data && (
            <section className="pub-section" aria-labelledby="payouts">
              <Stitched id="payouts">Where it has gone</Stitched>
              {payouts.length === 0 ? <p>No payouts yet. The next one runs tonight at 12:05 AM.</p> : <LedgerList rows={payouts} />}
            </section>
          )}

          {gifts.length > 0 && (
            <section className="pub-section" aria-labelledby="gifts">
              <Stitched id="gifts">Latest gifts in</Stitched>
              <LedgerList rows={gifts} />
            </section>
          )}
        </div>
        <aside className="pub-entry-side">
          <GivePanel target={{ kind: "SantaFund" }} onGiven={() => void reload()} />
          <p className="pub-small soft">On the 26th, anything left carries over into next month's fund.</p>
        </aside>
      </div>
    </>
  );
}
