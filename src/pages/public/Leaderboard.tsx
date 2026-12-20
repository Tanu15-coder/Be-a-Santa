import type { CSSProperties, ReactNode } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { Empty, Loading, PageHeader, Trouble } from "../../components/ui";
import { useLoad } from "../../components/useLoad";
import { Stitched } from "../../components/winter/Decor";
import { useSeen } from "../../components/winter/effects";
import { SackSleigh } from "../../components/winter/Sleigh";
import { countPhrase } from "../../components/words";
import { backend, type LeaderboardRow, type WishFeedRow } from "../../lib/backend";
import { formatRupees } from "../../lib/money";
import { DEMAND_WEIGHTS, WAITING_CAP_DAYS, WISH_WEIGHTS } from "../../lib/scores";

type Part = keyof typeof DEMAND_WEIGHTS;

/** One row of either board. tone picks the bar's colour. */
interface BoardItem {
  id: string;
  rank: number;
  title: string;
  from: string;
  remainingPaise: number;
  score: number;
  to: string;
  ngo: { id: string; name: string };
  parts: { tone: Part; label: string; points: number; max: number; why: string }[];
}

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

const demandItem = (row: LeaderboardRow): BoardItem => {
  const why = sentences(row);
  return {
    id: row.entryId, rank: row.rank, title: row.item, from: `${row.ngoName}, ${row.ngoCity}`,
    remainingPaise: row.remainingPaise, score: row.score, to: `/needs/${row.entryId}`,
    ngo: { id: row.ngoId, name: row.ngoName },
    parts: PARTS.map(({ key, label }) => ({ tone: key, label, points: row[key], max: DEMAND_WEIGHTS[key], why: why[key] })),
  };
};

const wishItem = (row: WishFeedRow): BoardItem => {
  const days = Math.round((row.waitingPoints / WISH_WEIGHTS.waiting) * WAITING_CAP_DAYS);
  return {
    id: row.entryId, rank: row.rank, title: `${row.beneficiaryFirstName ?? "A child"}: ${row.item}`, from: `${row.ngoName}, ${row.ngoCity}`,
    remainingPaise: row.remainingPaise, score: row.score, to: `/wishes/${row.entryId}`,
    ngo: { id: row.ngoId, name: row.ngoName },
    parts: [
      { tone: "neglect", label: "Remaining", points: row.remainingPoints, max: WISH_WEIGHTS.remaining, why: `${formatRupees(row.remainingPaise)} finishes it. The less it needs next to the costliest open wish, the more points it gets.` },
      {
        tone: "waiting", label: "Waiting", points: row.waitingPoints, max: WISH_WEIGHTS.waiting,
        why: days >= WAITING_CAP_DAYS
          ? `It has been open for ${WAITING_CAP_DAYS} days or more, which is full marks.`
          : `It has been open for ${days === 0 ? "less than a day" : `${days} ${days === 1 ? "day" : "days"}`}. Points keep growing until day ${WAITING_CAP_DAYS}.`,
      },
      { tone: "affordability", label: "Story", points: row.storyPoints, max: WISH_WEIGHTS.story, why: row.storyPoints > 0 ? "It has a photo or video, so it gets every point here." : "It has no photo or video, so it gets no points here." },
    ],
  };
};

function ScoreBar({ parts }: { parts: BoardItem["parts"] }) {
  const ref = useSeen<HTMLSpanElement>();
  return (
    <span className="score-bar" ref={ref} data-seen="false" aria-hidden="true">
      {parts.map(({ tone, points }, i) => (
        <i key={tone} className={`part-${tone}`} style={{ width: `${points}%`, "--i": i } as CSSProperties} />
      ))}
    </span>
  );
}

function BoardRow({ row, nextStop }: { row: BoardItem; nextStop: boolean }) {
  return (
    <li>
      {nextStop && (
        <div className="next-stop">
          <p>Next stop</p>
          <SackSleigh />
        </div>
      )}
      <details>
        <summary>
          <span className="pub-rank"><span className="sr-only">Rank </span>{row.rank}</span>
          <span className="board-what">
            <strong>{row.title}</strong>
            <span>{row.from}. {formatRupees(row.remainingPaise)} to go</span>
          </span>
          <span className="board-score"><b>{row.score}</b> of 100</span>
          <ScoreBar parts={row.parts} />
          <span className="score-parts">
            {row.parts.map(({ tone, label, points, max }) => (
              <span key={tone} className={`part-${tone}`}>{label} <b>{points}</b> of {max}</span>
            ))}
          </span>
          <span className="board-open">Why this rank</span>
        </summary>
        <div className="board-why">
          <h3>Why this rank</h3>
          <dl>
            {row.parts.map(({ tone, label, points, max, why }) => (
              <div key={tone}>
                <dt className={`part-${tone}`}>{label}, {points} of {max}</dt>
                <dd>{why}</dd>
              </div>
            ))}
          </dl>
          <div className="row">
            <Link className="button button-small" to={row.to}>Give to this</Link>
            <Link to={`/ngos/${row.ngo.id}`}>About {row.ngo.name}</Link>
          </div>
        </div>
      </details>
    </li>
  );
}

const loadDemands = async () => (await backend.getNgoLeaderboard()).map(demandItem);
const loadWishes = async () => (await backend.getWishFeed()).map(wishItem);

export function Leaderboard() {
  const [params, setParams] = useSearchParams();
  const wishes = params.get("tab") === "wishes";
  return (
    <Board
      key={wishes ? "wishes" : "needs"}
      wishes={wishes}
      tabs={
        <div className="row" role="group" aria-label="Choose a leaderboard">
          <button type="button" className={`button button-small ${wishes ? "button-quiet" : ""}`} aria-pressed={!wishes} onClick={() => setParams({}, { preventScrollReset: true })}>NGO needs</button>
          <button type="button" className={`button button-small ${wishes ? "" : "button-quiet"}`} aria-pressed={wishes} onClick={() => setParams({ tab: "wishes" }, { preventScrollReset: true })}>Wishes</button>
        </div>
      }
    />
  );
}

function Board({ wishes, tabs }: { wishes: boolean; tabs: ReactNode }) {
  const { data, error, reload } = useLoad(wishes ? loadWishes : loadDemands);
  const title = !data
    ? "Leaderboard"
    : wishes
      ? countPhrase(data.length, "wish is in line", "wishes are in line", "Every wish is funded")
      : countPhrase(data.length, "need is in line", "needs are in line", "Every need is funded");

  return (
    <>
      <PageHeader title={title} action={tabs}>
        {wishes
          ? "Wishes closest to coming true come first. This is also the order of the Wishes page."
          : "The Santa Fund starts at the top every night and pays for each need it can fully cover. The least-served NGOs come first."}
      </PageHeader>

      {error && <Trouble message={error} onRetry={reload} />}
      {!data && !error && <Loading />}
      {data?.length === 0 && (wishes
        ? <Empty title="No open wishes">Every wish is fully funded right now.</Empty>
        : <Empty title="No open needs">Every NGO demand is funded right now.</Empty>)}
      {data && data.length > 0 && <ol className="board">{data.map((row) => <BoardRow key={row.id} row={row} nextStop={!wishes && row.rank === 1} />)}</ol>}

      <section className="pub-section" aria-labelledby="score">
        <Stitched id="score">How the score stays fair</Stitched>
        {wishes ? (
          <p>
            Score = {WISH_WEIGHTS.remaining} × remaining + {WISH_WEIGHTS.waiting} × waiting + {WISH_WEIGHTS.story} × story.
            Wishes with less left to give rank higher, and they climb as they wait.
          </p>
        ) : (
          <p>
            Score = {DEMAND_WEIGHTS.neglect} × neglect + {DEMAND_WEIGHTS.affordability} × affordability + {DEMAND_WEIGHTS.waiting} × waiting.
            The fund pays for one need at a time, skips any it can't fully cover, and never part-pays. Skipped needs climb as they wait.
          </p>
        )}
      </section>
    </>
  );
}
