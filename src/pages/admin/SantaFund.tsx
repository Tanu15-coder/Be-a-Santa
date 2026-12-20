import { useState } from "react";
import { Loading, Notice, PageHeader } from "../../components/ui";
import { useAction, useLoad } from "../../components/useLoad";
import { backend, type PayoutLine, type PayoutResult } from "../../lib/backend";
import { formatDay, todayIST } from "../../lib/dates";
import { formatRupees } from "../../lib/money";

export function SantaFund() {
  const { data: fund, error, reload } = useLoad(backend.getFundState);
  const [result, setResult] = useState<PayoutResult>();
  const { busy, error: runError, run } = useAction();
  if (!fund) return error ? <Notice tone="bad">{error}</Notice> : <Loading />;

  const ranToday = fund.lastPayoutDay === (fund.simulatedToday ?? todayIST());

  function payout() {
    if (ranToday && !window.confirm("Today's payout has already run. Run it again?")) return;
    void run(async () => {
      setResult(undefined);
      setResult(await backend.runSantaFundPayout(ranToday));
      await reload();
    });
  }

  return (
    <div className="stack">
      <PageHeader title="Santa Fund">
        The payout funds open demands by score, highest first, and skips any it can't cover in full. It also runs daily at 12:05 AM.
      </PageHeader>
      <div className="clock">
        <div>
          <span>Balance</span>
          <strong>{formatRupees(fund.balancePaise)}</strong>
        </div>
        <div>
          <span>Last payout</span>
          <strong>{fund.lastPayoutDay ? formatDay(fund.lastPayoutDay) : "Never"}</strong>
        </div>
        <button className="button" disabled={busy} onClick={payout}>{busy ? "Running payout…" : "Run payout now"}</button>
      </div>
      {(runError ?? error) && <Notice tone="bad">{runError ?? error}</Notice>}
      <div aria-live="polite" className="stack">
        {result && !result.ran && <Notice tone="warn">Today's payout has already run. Nothing changed.</Notice>}
        {result?.ran && (
          <>
            <Lines title="Funded" lines={result.funded} empty="No open demand fits the balance." />
            <Lines title="Skipped, not enough in the fund" lines={result.skipped} empty="None." />
          </>
        )}
      </div>
    </div>
  );
}

function Lines({ title, lines, empty }: { title: string; lines: PayoutLine[]; empty: string }) {
  return (
    <section className="panel">
      <h2>{title} ({lines.length})</h2>
      {lines.length === 0 && <p className="soft">{empty}</p>}
      {lines.map((line) => (
        <p key={line.entryId}>
          <strong>{formatRupees(line.amountPaise)}</strong> for {line.item.toLowerCase()}, {line.ngoName}
        </p>
      ))}
    </section>
  );
}
