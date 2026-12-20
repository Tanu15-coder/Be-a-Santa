import { Loading, Notice, PageHeader } from "../../components/ui";
import { useAction, useLoad } from "../../components/useLoad";
import { backend } from "../../lib/backend";
import { addDays, formatDay, todayIST } from "../../lib/dates";

export function DemoClock() {
  const { data: fund, error, reload } = useLoad(backend.getFundState);
  const { busy, error: setError, run } = useAction();
  if (!fund) return error ? <Notice tone="bad">{error}</Notice> : <Loading />;

  const today = fund.simulatedToday ?? todayIST();
  const setDay = (day: string | null) => run(async () => { await backend.setDemoDate(day); await reload(); });

  return (
    <div className="stack">
      <PageHeader title="Demo clock">Moves the date for the whole site, to show deadlines, waiting time and the next day's payout.</PageHeader>
      <div className="clock">
        <div aria-live="polite">
          <span>{fund.simulatedToday ? "Simulated today" : "Today, the real date"}</span>
          <strong>{formatDay(today)}</strong>
        </div>
        <div className="row">
          {[1, 3, 15].map((days) => (
            <button key={days} className="button" disabled={busy} onClick={() => setDay(addDays(today, days))}>
              +{days} {days === 1 ? "day" : "days"}
            </button>
          ))}
          <button className="button button-quiet" disabled={busy || !fund.simulatedToday} onClick={() => setDay(null)}>Reset</button>
        </div>
      </div>
      {(setError ?? error) && <Notice tone="bad">{setError ?? error}</Notice>}
    </div>
  );
}
