import { useState } from "react";
import { Link, Navigate, useLocation } from "react-router-dom";
import { Notifications } from "../../components/Notifications";
import { Empty, Loading, Notice, Ribbon, Trouble } from "../../components/ui";
import { useLoad } from "../../components/useLoad";
import { Stitched } from "../../components/winter/Decor";
import { countPhrase } from "../../components/words";
import { backend } from "../../lib/backend";
import { currentDay } from "../../lib/dates";
import { countOpenDemands, MAX_OPEN_DEMANDS, postingBlock } from "../../lib/rules";
import { isOpen } from "../../lib/scores";
import type { Entry, Ngo } from "../../types/models";
import { needName } from "../public/helpers";
import { NeedsTable } from "./NeedsTable";
import { taskDue } from "./labels";
import { ProofOutcome, TaskCard } from "./TaskCard";

async function loadDashboard() {
  const ngo = await backend.getMyNgo();
  const [entries, fund, gifts] = await Promise.all([
    backend.listMyEntries(),
    backend.getFundState(),
    // The dashboard still works if only the list of donors fails to load.
    ngo ? backend.listGiftsToMyNgo().catch(() => []) : [],
  ]);
  return { ngo, entries, gifts, today: currentDay(fund) };
}

const needsNgo = (entry: Entry) => entry.status === "Funded" || entry.status === "Ordered";

function headline(ngo: Ngo, entries: Entry[]): string {
  const count = (status: Entry["status"]) => entries.filter((e) => e.status === status).length;
  const waiting = entries.filter(needsNgo).length;
  if (waiting === 0 && ngo.status === "Rejected") return "Your registration wasn't approved";
  if (waiting === 0 && ngo.status === "Suspended") return "Your account is suspended";
  if (waiting === 0 && ngo.status !== "Approved") return "We're checking your documents";
  if (count("Funded")) return countPhrase(count("Funded"), "need is funded and ready to buy", "needs are funded and ready to buy", "");
  if (count("Ordered")) return countPhrase(count("Ordered"), "delivery photo to add", "delivery photos to add", "");
  return countPhrase(entries.filter(isOpen).length, "need is raising money", "needs are raising money", "Nothing to do right now");
}

export function Dashboard() {
  const { data, error, reload } = useLoad(loadDashboard);
  const [checked, setChecked] = useState<string[]>([]);
  const posted = (useLocation().state as { posted?: string } | null)?.posted;

  if (!data) return error ? <Trouble message={error} onRetry={reload} /> : <Loading />;
  const { ngo, entries, gifts, today } = data;
  if (!ngo) return <Navigate to="/ngo/register" replace />;

  const canPost = !postingBlock(ngo, entries, "Wish");
  const canPostDemand = !postingBlock(ngo, entries, "Demand");
  const tasks = entries
    .filter((e) => needsNgo(e) || checked.includes(e.id))
    .sort((a, b) => (taskDue(a) ?? "9999").localeCompare(taskDue(b) ?? "9999"));
  const flagged = entries.filter((e) => e.status === "Flagged" && !checked.includes(e.id));
  const toBuy = tasks.filter((e) => e.status === "Funded");
  const toDeliver = tasks.filter((e) => e.status !== "Funded");
  const raising = entries.filter(isOpen);

  return (
    <>
      <header className="page-header">
        <div>
          <p className="kicker">{ngo.name}</p>
          <h1>{headline(ngo, entries)}</h1>
        </div>
        {canPost && (
          <div className="row">
            <Link className="button" to="/ngo/new?kind=Wish">Post a wish</Link>
            {canPostDemand && <Link className="button button-quiet" to="/ngo/new">Post a demand</Link>}
          </div>
        )}
      </header>
      {error && <Trouble message={error} onRetry={reload} />}
      {posted && <Notice tone="good">{posted} is posted. Donors can give to it now.</Notice>}
      <StatusNotice ngo={ngo} />

      {[
        { id: "buy", title: "Fully funded, buy now", rows: toBuy },
        { id: "deliver", title: "Ordered, add a delivery photo", rows: toDeliver },
      ].map(({ id, title, rows }) => rows.length > 0 && (
        <section key={id} className="stack" aria-labelledby={id}>
          <Stitched id={id}>{title}</Stitched>
          {rows.map((entry) => (
            <TaskCard
              key={entry.id} entry={entry} gifts={gifts.filter((g) => g.entryId === entry.id)} today={today}
              onChange={reload} onChecked={(id) => setChecked((ids) => [...ids, id])}
            />
          ))}
        </section>
      ))}

      {flagged.length > 0 && (
        <section className="stack" aria-labelledby="checking">
          <Stitched id="checking">Waiting for admin approval</Stitched>
          {flagged.map((entry) => (
            <article key={entry.id} className="task">
              <h3>{needName(entry)}</h3>
              <ProofOutcome entry={entry} />
            </article>
          ))}
        </section>
      )}

      {raising.length > 0 && (
        <section className="stack" aria-labelledby="needs">
          <Stitched id="needs">Still raising money</Stitched>
          <NeedsTable entries={raising} gifts={gifts} />
        </section>
      )}

      <Notifications />

      {(canPost || entries.length > 0) && <Slots entries={entries} canPost={canPostDemand} />}

      {entries.length > 0 ? (
        <p><Link to="/ngo/needs">See everything you've posted</Link></p>
      ) : (
        canPost && <Empty title="Nothing posted yet">Post a demand or a wish to start.</Empty>
      )}
    </>
  );
}

function Slots({ entries, canPost }: { entries: Entry[]; canPost: boolean }) {
  const open = entries.filter((e) => e.kind === "Demand" && isOpen(e));
  const free = Math.max(0, MAX_OPEN_DEMANDS - countOpenDemands(entries));
  return (
    <section className="stack" aria-labelledby="slots">
      <div>
        <Stitched id="slots">{`${countOpenDemands(entries)} of ${MAX_OPEN_DEMANDS} demands open`}</Stitched>
        <p className="soft slots-note">A slot frees up when a demand is fully funded. Wishes have no limit.</p>
      </div>
      <ul className="slots">
        {open.map((entry) => (
          <li key={entry.id} className="slot">
            <h3>{needName(entry)}</h3>
            <Ribbon raisedPaise={entry.amountRaisedPaise} askedPaise={entry.amountAskedPaise} />
          </li>
        ))}
        {Array.from({ length: free }, (_, i) => (
          <li key={i} className="slot slot-free">
            <p>Free slot</p>
            {canPost && <Link to="/ngo/new">Post a demand</Link>}
          </li>
        ))}
      </ul>
    </section>
  );
}

function StatusNotice({ ngo }: { ngo: Ngo }) {
  if (ngo.status === "Approved") return null;
  if (ngo.status === "Suspended") {
    return <Notice tone="bad" title="Your account is suspended">You can't post new needs. Everything you've already posted is still here.</Notice>;
  }
  if (ngo.status === "Rejected") {
    return <Notice tone="bad" title="Your registration was not approved">You can't post needs with this account.</Notice>;
  }
  return (
    <Notice tone="warn" title="Waiting for approval">
      An admin is checking your documents. You can post once they approve. Until then you can{" "}
      <Link to="/ngo/profile">update your profile</Link>.
    </Notice>
  );
}
