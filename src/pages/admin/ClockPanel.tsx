import { Notice } from "../../components/ui";
import { useAction } from "../../components/useLoad";
import { backend } from "../../lib/backend";
import { addDays, currentDay, formatDay } from "../../lib/dates";
import type { FundState } from "../../types/models";

export function ClockPanel({ fund, title, onChange }: { fund: FundState; title?: string; onChange(): Promise<void> }) {
  const { busy, error, run } = useAction();
  const today = currentDay(fund);
  const setDay = (day: string | null) => run(async () => { await backend.setDemoDate(day); await onChange(); });
  return (
    <section className="clock clock-gold" aria-label="Demo Clock">
      {title && <h2>{title}</h2>}
      <div aria-live="polite">
        <span>{fund.simulatedToday ? "Simulated today" : "Today, the real date"}</span>
        <strong key={today} className="nowrap calendar-leaf">{formatDay(today)}</strong>
      </div>
      <div className="row">
        {[1, 3, 15].map((days) => (
          <button key={days} type="button" className="button" disabled={busy} onClick={() => setDay(addDays(today, days))}>
            +{days} {days === 1 ? "day" : "days"}
          </button>
        ))}
        <button type="button" className="button button-quiet" disabled={busy || !fund.simulatedToday} onClick={() => setDay(null)}>Reset</button>
      </div>
      {error && <Notice tone="bad">{error}</Notice>}
    </section>
  );
}
