import type { CSSProperties } from "react";
import { Link } from "react-router-dom";
import { Empty, Loading, PageHeader, Trouble } from "../../components/ui";
import { useLoad } from "../../components/useLoad";
import { Stitched } from "../../components/winter/Decor";
import { useSeen } from "../../components/winter/effects";
import { SackSleigh } from "../../components/winter/Sleigh";
import { countPhrase } from "../../components/words";
import { backend, type LeaderboardRow } from "../../lib/backend";
import { formatRupees } from "../../lib/money";
import { DEMAND_WEIGHTS, WAITING_CAP_DAYS } from "../../lib/scores";

type Part = keyof typeof DEMAND_WEIGHTS;

const PARTS: { key: Part; label: string }[] = [
  { key: "neglect", label: "Neglect" },
  { key: "affordability", label: "Affordability" },
  { key: "waiting", label: "Waiting" },
];

function sentences(row: LeaderboardRow): Record<Part, string> {
  const done = Math.round(100 - (row.neglect / DEMAND_WEIGHTS.neglect) * 100);
  const days = Math.round((row.waiting / DEMAND_WEIGHTS.waiting) * WAITING_CAP_DAYS);
  return {
    neglect: done <= 0
      ? `${row.ngoName} hasn't had any of its needs completed yet, so it gets every point here.`
      : `About ${done}% of the needs ${row.ngoName} posted are already completed.`,
    affordability: row.affordability <= 0
      ? `It needs ${formatRupees(row.remainingPaise)}, the most of any open need, so it gets no points here.`
      : `${formatRupees(row.remainingPaise)} finishes it. The less it needs next to the costliest open need, the more points it gets.`,
    waiting: days >= WAITING_CAP_DAYS
      ? `It has been open for ${WAITING_CAP_DAYS} days or more, which is full marks.`
      : `It has been open for ${days === 0 ? "less than a day" : `${days} ${days === 1 ? "day" : "days"}`}. Points keep growing until day ${WAITING_CAP_DAYS}.`,
  };
}

function ScoreBar({ row }: { row: LeaderboardRow }) {
  const ref = useSeen<HTMLSpanElement>();
  return (
    <span className="score-bar" ref={ref} data-seen="false" aria-hidden="true">
      {PARTS.map(({ key }, i) => (
        <i key={key} className={`part-${key}`} style={{ width: `${row[key]}%`, "--i": i } as CSSProperties} />
      ))}
    </span>
  );
}

function BoardRow({ row }: { row: LeaderboardRow }) {
  const why = sentences(row);
  return (
    <li>
      {row.rank === 1 && (
        <div className="next-stop">
          <p>Next stop</p>
          <SackSleigh />
        </div>
      )}
      <details>
        <summary>
          <span className="pub-rank"><span className="sr-only">Rank </span>{row.rank}</span>
          <span className="board-what">
            <strong>{row.item}</strong>
            <span>{row.ngoName}, {row.ngoCity}. {formatRupees(row.remainingPaise)} to go</span>
          </span>
          <span className="board-score"><b>{row.score}</b> of 100</span>
          <ScoreBar row={row} />
          <span className="score-parts">
            {PARTS.map(({ key, label }) => (
              <span key={key} className={`part-${key}`}>{label} <b>{row[key]}</b> of {DEMAND_WEIGHTS[key]}</span>
            ))}
          </span>
          <span className="board-open">Why this rank</span>
        </summary>
        <div className="board-why">
          <h3>Why this rank</h3>
          <dl>
            {PARTS.map(({ key, label }) => (
              <div key={key}>
                <dt className={`part-${key}`}>{label}, {row[key]} of {DEMAND_WEIGHTS[key]}</dt>
                <dd>{why[key]}</dd>
              </div>
            ))}
          </dl>
          <div className="row">
            <Link className="button button-small" to={`/needs/${row.entryId}`}>Give to this</Link>
            <Link to={`/ngos/${row.ngoId}`}>About {row.ngoName}</Link>
          </div>
        </div>
      </details>
    </li>
  );
}

export function Leaderboard() {
  const { data, error, reload } = useLoad(() => backend.getNgoLeaderboard());
  const title = data ? countPhrase(data.length, "need is in line", "needs are in line", "Every need is funded") : "Leaderboard";

  return (
    <>
      <PageHeader title={title}>
        The Santa Fund starts at the top every night and pays for each need it can fully cover. The least-served NGOs come first.
      </PageHeader>

      {error && <Trouble message={error} onRetry={reload} />}
      {!data && !error && <Loading />}
      {data?.length === 0 && <Empty title="No open needs">Every NGO demand is funded right now.</Empty>}
      {data && data.length > 0 && <ol className="board">{data.map((row) => <BoardRow key={row.entryId} row={row} />)}</ol>}

      <section className="pub-section" aria-labelledby="score">
        <Stitched id="score">How the score stays fair</Stitched>
        <p>
          Score = {DEMAND_WEIGHTS.neglect} × neglect + {DEMAND_WEIGHTS.affordability} × affordability + {DEMAND_WEIGHTS.waiting} × waiting.
          The fund pays for one need at a time, skips any it can't fully cover, and never part-pays. Skipped needs climb as they wait.
        </p>
      </section>
    </>
  );
}
