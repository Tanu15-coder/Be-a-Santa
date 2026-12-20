import { Link, Navigate, useLocation } from "react-router-dom";
import { Notifications } from "../../components/Notifications";
import { Loading, Notice, PageHeader } from "../../components/ui";
import { useLoad } from "../../components/useLoad";
import { backend } from "../../lib/backend";
import { todayIST } from "../../lib/dates";
import { countOpenDemands, MAX_OPEN_DEMANDS, postingBlock } from "../../lib/rules";
import type { Entry, Ngo } from "../../types/models";
import { EntryCard } from "./EntryCard";

async function loadDashboard() {
  const [ngo, entries, fund] = await Promise.all([backend.getMyNgo(), backend.listMyEntries(), backend.getFundState()]);
  return { ngo, entries, today: fund.simulatedToday ?? todayIST() };
}

const SECTIONS: { title: string; empty?: string; statuses: Entry["status"][] }[] = [
  { title: "Needs your action", statuses: ["Flagged", "Funded", "Ordered"] },
  { title: "Collecting gifts", empty: "Nothing is open right now. Post a demand or a wish to start.", statuses: ["PartlyFunded", "Open"] },
  { title: "Finished", statuses: ["Delivered", "Closed", "Cancelled"] },
];

export function Dashboard() {
  const { data, error, reload } = useLoad(loadDashboard);
  const posted = (useLocation().state as { posted?: string } | null)?.posted;

  if (!data) return error ? <Notice tone="bad">{error}</Notice> : <Loading />;
  const { ngo, entries, today } = data;
  if (!ngo) return <Navigate to="/ngo/register" replace />;

  const canPost = !postingBlock(ngo, entries, "Wish");
  const demandBlock = postingBlock(ngo, entries, "Demand");

  return (
    <div className="stack">
      <PageHeader
        title={ngo.name}
        action={
          canPost && (
            <div className="row">
              {!demandBlock && <Link className="button button-quiet" to="/ngo/new">Post a demand</Link>}
              <Link className="button" to="/ngo/new?kind=Wish">Post a wish</Link>
            </div>
          )
        }
      >
        {countOpenDemands(entries)} of {MAX_OPEN_DEMANDS} open demands used. Wishes have no limit.
      </PageHeader>
      {error && <Notice tone="bad">{error}</Notice>}
      {posted && <Notice tone="good">{posted} is posted. Donors can give to it now.</Notice>}
      <StatusNotice ngo={ngo} />
      <Notifications />
      {SECTIONS.map(({ title, empty, statuses }) => {
        const shown = entries
          .filter((e) => statuses.includes(e.status))
          .sort((a, b) => statuses.indexOf(a.status) - statuses.indexOf(b.status));
        if (!shown.length && (!empty || !canPost)) return null;
        return (
          <section key={title} className="stack">
            <h2>{title}</h2>
            {shown.length ? shown.map((e) => <EntryCard key={e.id} entry={e} today={today} onChange={reload} />) : <p className="soft">{empty}</p>}
          </section>
        );
      })}
    </div>
  );
}

function StatusNotice({ ngo }: { ngo: Ngo }) {
  if (ngo.status === "Pending") {
    return (
      <Notice tone="warn" title="Waiting for approval">
        An admin is checking your documents. You can post once they approve. Until then you can{" "}
        <Link to="/ngo/profile">update your profile</Link>.
      </Notice>
    );
  }
  if (ngo.status === "Suspended") {
    return <Notice tone="bad" title="Your account is suspended">You can't post new needs. Existing entries stay visible to you here.</Notice>;
  }
  if (ngo.status === "Rejected") {
    return <Notice tone="bad" title="Your registration was not approved">You can't post needs with this account.</Notice>;
  }
  return null;
}
