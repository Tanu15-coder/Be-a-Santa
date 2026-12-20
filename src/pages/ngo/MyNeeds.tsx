import { Link, Navigate } from "react-router-dom";
import { Empty, Loading, PageHeader, Trouble } from "../../components/ui";
import { useLoad } from "../../components/useLoad";
import { Stitched } from "../../components/winter/Decor";
import { backend } from "../../lib/backend";
import type { EntryStatus } from "../../types/models";
import { NeedsTable } from "./NeedsTable";

const GROUPS: { id: string; title: string; note?: string; statuses: EntryStatus[] }[] = [
  { id: "raising", title: "Still raising money", note: "Donors can give to these now.", statuses: ["Open", "PartlyFunded"] },
  { id: "buy", title: "Fully funded, buy now", statuses: ["Funded"] },
  { id: "ordered", title: "Ordered, add a delivery photo", statuses: ["Ordered"] },
  { id: "approval", title: "Waiting for admin approval", note: "An admin is checking the delivery photo.", statuses: ["Flagged"] },
  { id: "done", title: "Delivered", statuses: ["Delivered", "Closed"] },
  { id: "cancelled", title: "Cancelled", statuses: ["Cancelled"] },
];

async function loadNeeds() {
  const ngo = await backend.getMyNgo();
  const [entries, gifts] = await Promise.all([
    backend.listMyEntries(),
    // The list still works if only the donors fail to load.
    ngo ? backend.listGiftsToMyNgo().catch(() => []) : [],
  ]);
  return { ngo, entries, gifts };
}

/** Everything this NGO has posted, whatever its status, and nothing from other NGOs. */
export function MyNeeds() {
  const { data, error, reload } = useLoad(loadNeeds);
  if (!data) return error ? <Trouble message={error} onRetry={reload} /> : <Loading />;
  const { ngo, entries, gifts } = data;
  if (!ngo) return <Navigate to="/ngo/register" replace />;
  return (
    <>
      <PageHeader title="My wishes and demands">Only what {ngo.name} has posted. New posts go live straight away.</PageHeader>
      {error && <Trouble message={error} onRetry={reload} />}
      {entries.length === 0 && (
        <Empty title="Nothing posted yet">
          {ngo.status === "Approved" ? <Link to="/ngo/new">Post a demand or a wish</Link> : "You can post once an admin approves your registration."}
        </Empty>
      )}
      {GROUPS.map(({ id, title, note, statuses }) => {
        const rows = entries.filter((e) => statuses.includes(e.status));
        return rows.length > 0 && (
          <section key={id} className="stack" aria-labelledby={id}>
            <div>
              <Stitched id={id}>{title}</Stitched>
              {note && <p className="soft slots-note">{note}</p>}
            </div>
            <NeedsTable entries={rows} gifts={gifts} />
          </section>
        );
      })}
    </>
  );
}
