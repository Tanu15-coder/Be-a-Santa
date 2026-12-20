import { Link } from "react-router-dom";
import { Loading, Notice, PageHeader } from "../../components/ui";
import { useLoad } from "../../components/useLoad";
import { backend } from "../../lib/backend";
import { formatDay } from "../../lib/dates";
import { formatRupees } from "../../lib/money";
import { GivePanel } from "./parts";

export function SantaFund() {
  const { data, error, reload } = useLoad(async () => {
    const [fund, ledger] = await Promise.all([backend.getFundState(), backend.listFundLedger()]);
    return { fund, ledger };
  });
  const payouts = data?.ledger.filter((r) => r.type === "Payout").slice(0, 8) ?? [];
  const gifts = data?.ledger.filter((r) => r.type === "In").slice(0, 5) ?? [];

  return (
    <>
      <PageHeader title="Santa Fund" tone="pine">Don't know whom to help? Give here, and every day the fund fully pays for the NGO needs that are least met.</PageHeader>
      {error && <Notice tone="bad">{error}</Notice>}
      {!data && !error && <Loading />}

      <div className="pub-entry">
        <div className="pub-entry-main">
          {data && (
            <div className="clock pub-balance">
              <div>
                <span>In the fund now</span>
                <strong>{formatRupees(data.fund.balancePaise)}</strong>
              </div>
              {data.fund.lastPayoutDay && <span>Last payout: {formatDay(data.fund.lastPayoutDay)}</span>}
            </div>
          )}

          <section aria-labelledby="how">
            <h2 id="how">How the fund works</h2>
            <ol className="pub-steps">
              <li><strong>You give without choosing</strong><span>Any amount from ₹1.</span></li>
              <li><strong>Every day it pays out</strong><span>It fully funds open needs from the top of the <Link to="/leaderboard">leaderboard</Link>, one at a time.</span></li>
              <li><strong>On the 26th, the rest carries over</strong><span>Into next month's fund. Nothing is part-paid.</span></li>
            </ol>
          </section>

          <section aria-labelledby="payouts" className="stack">
            <h2 id="payouts">Recent payouts</h2>
            {data && payouts.length === 0 && <p className="soft">No payouts yet. The next one runs tonight at 12:05 AM.</p>}
            <ul className="pub-list">
              {payouts.map((p) => (
                <li key={p.id}>
                  <span>
                    {p.entryId ? <Link to={`/needs/${p.entryId}`}>{p.note ?? "A need"}</Link> : p.note}
                  </span>
                  <strong>{formatRupees(p.amountPaise)}</strong>
                  <span className="soft">{formatDay(p.day)}</span>
                </li>
              ))}
            </ul>
          </section>

          {gifts.length > 0 && (
            <section aria-labelledby="gifts" className="stack">
              <h2 id="gifts">Latest gifts in</h2>
              <ul className="pub-list">
                {gifts.map((g) => (
                  <li key={g.id}>
                    <span>{g.note ?? "A gift"}</span>
                    <strong>{formatRupees(g.amountPaise)}</strong>
                    <span className="soft">{formatDay(g.day)}</span>
                  </li>
                ))}
              </ul>
            </section>
          )}
        </div>
        <aside className="pub-entry-side">
          <GivePanel target={{ kind: "SantaFund" }} onGiven={() => void reload()} />
        </aside>
      </div>
    </>
  );
}
