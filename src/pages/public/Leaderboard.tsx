import { Link } from "react-router-dom";
import { Loading, Notice, PageHeader } from "../../components/ui";
import { useLoad } from "../../components/useLoad";
import { backend } from "../../lib/backend";
import { formatRupees } from "../../lib/money";
import { DEMAND_WEIGHTS, WAITING_CAP_DAYS } from "../../lib/scores";

function Bar({ label, points, outOf, says }: { label: string; points: number; outOf: number; says: string }) {
  return (
    <div className="pub-bar">
      <div className="pub-bar-head">
        <strong>{label}</strong>
        <span>{points} of {outOf}</span>
      </div>
      <div className="pub-bar-track" aria-hidden="true">
        <span style={{ width: `${(points / outOf) * 100}%` }} />
      </div>
      <p className="pub-small soft">{says}</p>
    </div>
  );
}

export function Leaderboard() {
  const { data, error } = useLoad(() => backend.getNgoLeaderboard());

  return (
    <>
      <PageHeader title="NGO leaderboard">
        The Santa Fund pays out every day, from the top of this list, to the NGOs whose needs are least met.
      </PageHeader>

      {error && <Notice tone="bad">{error}</Notice>}
      {!data && !error && <Loading />}
      {data && data.length === 0 && <Notice title="No open needs">Every NGO demand is funded right now.</Notice>}

      <ol className="pub-board">
        {data?.map((row) => (
          <li key={row.entryId}>
            <details>
              <summary>
                <span className="pub-rank" aria-label={`Rank ${row.rank}`}>{row.rank}</span>
                <span className="pub-board-what">
                  <strong>{row.item}</strong>
                  <span className="soft">{row.ngoName}, {row.ngoCity}</span>
                </span>
                <span className="pub-board-left">
                  {formatRupees(row.remainingPaise)}
                  <span className="soft pub-small">to go</span>
                </span>
                <span className="pub-score">
                  {row.score}
                  <span className="soft pub-small">of 100</span>
                </span>
              </summary>
              <div className="pub-why">
                <h3>Why this rank</h3>
                <Bar label="Neglect" points={row.neglect} outOf={DEMAND_WEIGHTS.neglect} says="How little of this NGO's list has been done so far." />
                <Bar label="Affordability" points={row.affordability} outOf={DEMAND_WEIGHTS.affordability} says="How cheap it is to finish, compared with the other open needs." />
                <Bar label="Waiting" points={row.waiting} outOf={DEMAND_WEIGHTS.waiting} says={`How long it has been open, up to ${WAITING_CAP_DAYS} days.`} />
                <div className="row">
                  <Link className="button button-small" to={`/needs/${row.entryId}`}>Give to this</Link>
                  <Link to={`/ngos/${row.ngoId}`}>About {row.ngoName}</Link>
                </div>
              </div>
            </details>
          </li>
        ))}
      </ol>

      <Notice title="How the score is fair">
        Score = 50 × neglect + 30 × affordability + 20 × waiting. The Santa Fund funds one demand at a time from the top,
        skips any it can't fully cover, and never part-pays.
      </Notice>
    </>
  );
}
