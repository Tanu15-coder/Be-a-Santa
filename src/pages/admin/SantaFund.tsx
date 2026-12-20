import { useState } from "react";
import { PayoutRoute } from "../../components/PayoutRoute";
import { Loading, Notice, PageHeader, Trouble } from "../../components/ui";
import { useAction, useLoad } from "../../components/useLoad";
import { ConfirmDialog } from "../../components/winter/ConfirmDialog";
import { Stitched } from "../../components/winter/Decor";
import { countPhrase } from "../../components/words";
import { backend, type PayoutLine, type PayoutResult } from "../../lib/backend";
import { currentDay, formatDay } from "../../lib/dates";
import { formatRupees } from "../../lib/money";
import { planPayout } from "../../lib/payout";

const sumOf = (lines: PayoutLine[]) => lines.reduce((sum, line) => sum + line.amountPaise, 0);

export function SantaFund() {
  const { data, error, reload } = useLoad(async () => {
    const [fund, entries, ngos] = await Promise.all([backend.getFundState(), backend.listEntries(), backend.listNgos()]);
    return { fund, entries, ngos };
  });
  const [done, setDone] = useState<{ result: PayoutResult; startPaise: number }>();
  const [asking, setAsking] = useState(false);
  const { busy, error: runError, run } = useAction();
  if (!data) return error ? <Trouble message={error} onRetry={reload} /> : <Loading />;

  const { fund } = data;
  const today = currentDay(fund);
  const ranToday = fund.lastPayoutDay === today;
  const plan = planPayout(data.entries, data.ngos, fund.balancePaise, today);
  const planned = plan.funded.length + plan.skipped.length;

  const payout = () =>
    run(async () => {
      setDone(undefined);
      const result = await backend.runSantaFundPayout(ranToday);
      const after = await backend.getFundState();
      setDone({ result, startPaise: after.balancePaise + sumOf(result.funded) });
      await reload();
    });

  return (
    <>
      <PageHeader title="Santa Fund payout">
        It pays for open demands by score, highest first, and skips any it can't cover in full. It also runs daily at 12:05 AM.
      </PageHeader>
      {error && <Trouble message={error} onRetry={reload} />}
      <div className="clock">
        <div><span>In the sack</span><strong>{formatRupees(fund.balancePaise)}</strong></div>
        <div><span>Last payout</span><strong className="nowrap">{fund.lastPayoutDay ? formatDay(fund.lastPayoutDay) : "Never"}</strong></div>
        <div><span>Today</span><strong className="nowrap">{formatDay(today)}</strong></div>
        <button type="button" className="button" disabled={busy} onClick={() => setAsking(true)}>
          {busy ? "Running payout…" : ranToday ? "Run it again" : "Run payout now"}
        </button>
      </div>
      {runError && <Notice tone="bad">{runError}</Notice>}
      {ranToday && !done && <Notice tone="warn">Today's payout has already run. Running it again uses what's left in the fund.</Notice>}

      <div aria-live="polite" className="stack">
        {done && !done.result.ran && <Notice tone="warn">Today's payout has already run. Nothing changed.</Notice>}
        {done?.result.ran && <Result {...done} />}
      </div>

      {!done?.result.ran && (
        <section className="panel-plain" aria-labelledby="preview">
          <Stitched id="preview">What a payout would do now</Stitched>
          {planned === 0 ? (
            <p>No demand is waiting, so the money would stay in the fund.</p>
          ) : (
            <>
              <p><span className="preview-label">Preview</span> Nothing has been paid yet.</p>
              <PayoutRoute funded={plan.funded} skipped={plan.skipped} startPaise={fund.balancePaise} />
            </>
          )}
        </section>
      )}

      {asking && (
        <ConfirmDialog
          title={ranToday ? "Run today's payout again?" : "Run the payout?"}
          confirmLabel={ranToday ? "Run it again" : "Run payout"}
          onConfirm={() => void payout()}
          onClose={() => setAsking(false)}
        >
          {ranToday && <p>Today's payout has already run once.</p>}
          {plan.funded.length === 0 ? (
            <p>No open demand fits the balance, so nothing would be paid.</p>
          ) : (
            <>
              <ul className="payout-lines">
                {plan.funded.map((line) => <li key={line.entryId}><span>{line.item}, {line.ngoName}</span><strong>{formatRupees(line.amountPaise)}</strong></li>)}
              </ul>
              <p><b>{formatRupees(plan.balanceAfterPaise)}</b> stays in the fund. A payout can't be undone.</p>
            </>
          )}
        </ConfirmDialog>
      )}
    </>
  );
}

function Result({ result, startPaise }: { result: PayoutResult; startPaise: number }) {
  return (
    <section className="panel-plain" aria-labelledby="result">
      <Stitched id="result">{countPhrase(result.funded.length, "need is paid for", "needs are paid for", "No need fitted the balance")}</Stitched>
      <p>
        <b>{formatRupees(sumOf(result.funded))}</b> went out and <b>{formatRupees(startPaise - sumOf(result.funded))}</b> stays in the fund.
        {result.skipped.length > 0 && ` ${countPhrase(result.skipped.length, "need was skipped and gains", "needs were skipped and gain", "")} points while waiting.`}
      </p>
      {result.funded.length + result.skipped.length > 0 && <PayoutRoute travel funded={result.funded} skipped={result.skipped} startPaise={startPaise} />}
    </section>
  );
}
