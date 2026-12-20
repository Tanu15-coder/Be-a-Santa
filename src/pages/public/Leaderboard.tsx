import { Link, useSearchParams } from "react-router-dom";
import { Loading, Notice } from "../../components/ui";
import { useLoad } from "../../components/useLoad";
import { backend, type LeaderboardRow, type WishFeedRow } from "../../lib/backend";
import { formatRupees } from "../../lib/money";
import { DEMAND_WEIGHTS, WAITING_CAP_DAYS, WISH_WEIGHTS } from "../../lib/scores";

const round = (n: number) => Math.round(n * 10) / 10;

interface Part {
  label: string;
  points: number;
  tone: "pine" | "gold" | "pink";
}

/** One bar made of the score's parts, out of 100. */
function ScoreBar({ parts }: { parts: Part[] }) {
  return (
    <div className="pub-stack" role="img" aria-label={parts.map((p) => `${p.label} ${round(p.points)}`).join(", ")}>
      {parts.map((p) =>
        p.points > 0 ? (
          <span key={p.label} className={`pub-stack-${p.tone}`} style={{ width: `${p.points}%` }}>
            {p.points >= 6 ? round(p.points) : ""}
          </span>
        ) : null,
      )}
    </div>
  );
}

function Weights({ items }: { items: { points: number; label: string; says: string; tone: string }[] }) {
  return (
    <div className="pub-weights">
      {items.map((i) => (
        <div key={i.label} className={`pub-weight-${i.tone}`}>
          <p><strong>{i.points}</strong> {i.label}</p>
          <p className="pub-small">{i.says}</p>
        </div>
      ))}
    </div>
  );
}

function demandReason(row: LeaderboardRow): string {
  const neglect = row.neglect / DEMAND_WEIGHTS.neglect;
  const cheap = row.affordability / DEMAND_WEIGHTS.affordability;
  const first = neglect >= 0.99 ? "None of its demands are done yet" : neglect >= 0.5 ? "Few of its demands are done" : "Most of its demands are done";
  const second = cheap >= 0.66 ? "this one is cheap to finish" : cheap <= 0.2 ? "it costs the most to finish" : "it costs a fair amount to finish";
  return `${first}, and ${second}.`;
}

function NgoBoard() {
  const { data, error } = useLoad(() => backend.getNgoLeaderboard());
  return (
    <>
      {error && <Notice tone="bad">{error}</Notice>}
      {!data && !error && <Loading />}
      {data && data.length === 0 && <Notice title="No open needs">Every NGO demand is funded right now.</Notice>}
      <ol className="pub-board">
        {data?.map((row) => (
          <li key={row.entryId} className="tag pub-board-row">
            <span className="pub-rank" aria-label={`Rank ${row.rank}`}>{row.rank}</span>
            <div className="pub-board-what">
              <h3>
                <Link to={`/needs/${row.entryId}`}>{row.item}</Link>{" "}
                <Link className="pub-board-ngo" to={`/ngos/${row.ngoId}`}>{row.ngoName}, {row.ngoCity}</Link>
              </h3>
              <ScoreBar
                parts={[
                  { label: "Neglect", points: row.neglect, tone: "pine" },
                  { label: "Affordability", points: row.affordability, tone: "gold" },
                  { label: "Waiting", points: row.waiting, tone: "pink" },
                ]}
              />
              <p className="pub-small">{demandReason(row)}</p>
            </div>
            <div className="pub-board-side">
              <p className="pub-score">{round(row.score)} <span className="soft pub-small">of 100</span></p>
              <p className="pub-small"><strong>{formatRupees(row.remainingPaise)}</strong> to go</p>
              <Link className="button button-small" to={`/needs/${row.entryId}`}>Give<span className="sr-only"> to {row.item}</span></Link>
            </div>
          </li>
        ))}
      </ol>
      <Notice title="How the score is fair">
        The Santa Fund funds one demand at a time from the top, skips any it can't fully cover, and never part-pays. In
        the bars, green is neglect, yellow is affordability and pink is waiting.
      </Notice>
    </>
  );
}

function WishBoard() {
  const { data, error } = useLoad(() => backend.getWishFeed());
  return (
    <>
      {error && <Notice tone="bad">{error}</Notice>}
      {!data && !error && <Loading />}
      {data && data.length === 0 && <Notice title="No open wishes">Every wish is fully funded right now.</Notice>}
      <ol className="pub-board">
        {data?.map((row: WishFeedRow) => {
          const name = row.beneficiaryFirstName ?? "A wish";
          return (
            <li key={row.entryId} className="tag pub-board-row">
              <span className="pub-rank" aria-label={`Rank ${row.rank}`}>{row.rank}</span>
              <div className="pub-board-what">
                <h3>
                  <Link to={`/wishes/${row.entryId}`}>{name}{row.ageGroup && `, ${row.ageGroup}`}</Link>{" "}
                  <span className="pub-board-ngo">{row.item}, {row.ngoName}</span>
                </h3>
                <ScoreBar
                  parts={[
                    { label: "Remaining", points: row.remainingPoints, tone: "pine" },
                    { label: "Waiting", points: row.waitingPoints, tone: "gold" },
                    { label: "Story", points: row.storyPoints, tone: "pink" },
                  ]}
                />
              </div>
              <div className="pub-board-side">
                <p className="pub-score">{round(row.score)} <span className="soft pub-small">of 100</span></p>
                <p className="pub-small"><strong>{formatRupees(row.remainingPaise)}</strong> to go</p>
                <Link className="button button-small" to={`/wishes/${row.entryId}`}>Give<span className="sr-only"> to {name}'s wish</span></Link>
              </div>
            </li>
          );
        })}
      </ol>
      <Notice title="How wishes are ranked">
        Wishes that are closest to coming true rank highest, with a boost for wishes that have waited longer and those with
        a story. This is the order of the Wishes page. In the bars, green is amount remaining, yellow is waiting and pink
        is story.
      </Notice>
    </>
  );
}

export function Leaderboard() {
  const [params, setParams] = useSearchParams();
  const wishes = params.get("tab") === "wishes";

  return (
    <>
      <section className="pub-band pub-band-berry pub-board-head">
        <div className="pub-band-inner stack">
          <h1>{wishes ? "Wish leaderboard" : "NGO leaderboard"}</h1>
          <p>
            {wishes
              ? "The order of the wish feed: wishes closest to coming true come first."
              : "The Santa Fund pays out every day, from the top of this list, to the NGOs whose needs are least met."}
          </p>
          <div className="pub-tabs" role="tablist" aria-label="Leaderboards">
            <button type="button" role="tab" aria-selected={!wishes} onClick={() => setParams({})}>NGO needs</button>
            <button type="button" role="tab" aria-selected={wishes} onClick={() => setParams({ tab: "wishes" })}>Wishes</button>
          </div>
          {wishes ? (
            <Weights
              items={[
                { points: WISH_WEIGHTS.remaining, label: "remaining", says: "Less left to give ranks higher", tone: "white" },
                { points: WISH_WEIGHTS.waiting, label: "waiting", says: `Days open, up to ${WAITING_CAP_DAYS}`, tone: "gold" },
                { points: WISH_WEIGHTS.story, label: "story", says: "The wish has a story", tone: "pink" },
              ]}
            />
          ) : (
            <Weights
              items={[
                { points: DEMAND_WEIGHTS.neglect, label: "neglect", says: "How little of this NGO's list has been done so far", tone: "white" },
                { points: DEMAND_WEIGHTS.affordability, label: "affordability", says: "How cheap it is to finish, next to the others", tone: "gold" },
                { points: DEMAND_WEIGHTS.waiting, label: "waiting", says: `Days open, up to ${WAITING_CAP_DAYS}`, tone: "pink" },
              ]}
            />
          )}
        </div>
      </section>
      <div className="pub-board-body" role="tabpanel">{wishes ? <WishBoard /> : <NgoBoard />}</div>
    </>
  );
}
