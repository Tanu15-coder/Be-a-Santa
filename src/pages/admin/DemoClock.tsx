import { useState } from "react";
import { Loading, Notice, PageHeader } from "../../components/ui";
import { useAction, useLoad } from "../../components/useLoad";
import { backend } from "../../lib/backend";
import { addDays, formatDay, next26th, todayIST } from "../../lib/dates";
import { formatPaise } from "../../lib/money";

export function DemoClock() {
  const { data: fund, error, reload } = useLoad(backend.getFundState);
  const [result, setResult] = useState<string>();
  const action = useAction();
  if (!fund) return error ? <Notice tone="bad">{error}</Notice> : <Loading />;

  const today = fund.simulatedToday ?? todayIST();
  const the26th = next26th(today);

  const setDay = (day: string) =>
    action.run(async () => {
      setResult(undefined);
      await backend.setDemoDate(day);
      await reload();
      setResult(`The site now treats today as ${formatDay(day)}.`);
    });
  const runJob = (job: () => Promise<string>) =>
    action.run(async () => {
      setResult(undefined);
      const summary = await job();
      await reload();
      setResult(summary);
    });

  const jobs = [
    { title: "Santa Fund payout", text: "Funds open demands by score, highest first, while the money lasts. Runs daily at 12:05 AM.", label: "Run payout now", job: backend.runSantaFundPayout },
    { title: "Deadline check", text: "Flags entries that were not ordered or proved in time. Runs daily at 12:10 AM.", label: "Run deadline check", job: backend.checkDeadlines },
    { title: "Monthly close", text: "Carries the leftover into next month and asks donors about unfinished wishes. Runs on the 26th at 11:30 PM.", label: "Run monthly close", job: backend.runMonthlyClose },
  ];

  return (
    <div className="stack">
      <PageHeader title="Demo clock">Move the date forward and run the scheduled jobs by hand.</PageHeader>
      <div className="clock">
        <div>
          <span>{fund.simulatedToday ? "Simulated today" : "Today"}</span>
          <strong>{formatDay(today)}</strong>
        </div>
        <div>
          <span>Santa Fund balance</span>
          <strong>{formatPaise(fund.balancePaise)}</strong>
        </div>
        <div className="row">
          <button className="button" disabled={action.busy} onClick={() => setDay(addDays(today, 1))}>Advance one day</button>
          <button className="button" disabled={action.busy || today === the26th} onClick={() => setDay(the26th)}>Jump to the 26th</button>
        </div>
      </div>
      <div aria-live="polite">{result && <Notice tone="good">{result}</Notice>}</div>
      {(action.error ?? error) && <Notice tone="bad">{action.error ?? error}</Notice>}
      {jobs.map(({ title, text, label, job }) => (
        <article key={title} className="panel panel-row">
          <div>
            <h2>{title}</h2>
            <p className="soft">{text}</p>
          </div>
          <button className="button button-quiet" disabled={action.busy} onClick={() => runJob(job)}>{label}</button>
        </article>
      ))}
    </div>
  );
}
