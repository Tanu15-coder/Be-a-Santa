import { Ribbon, StatusPill } from "../../components/ui";
import { formatDay } from "../../lib/dates";
import { formatRupees } from "../../lib/money";
import type { Entry, EntryStatus } from "../../types/models";
import { needName } from "../public/helpers";
import { ProofOutcome } from "./TaskCard";

const ORDER: EntryStatus[] = ["PartlyFunded", "Open", "Flagged", "Funded", "Ordered", "Delivered", "Closed", "Cancelled"];

function nextDate(entry: Entry): [string, string] {
  if (entry.deliveredAt) return ["Arrived", entry.deliveredAt];
  if (entry.status === "Funded" && entry.orderBy) return ["Order by", entry.orderBy];
  if (entry.status === "Ordered" && entry.proofDue) return ["Photo by", entry.proofDue];
  return ["Posted", entry.createdAt];
}

export function NeedsTable({ entries }: { entries: Entry[] }) {
  const rows = [...entries].sort((a, b) => ORDER.indexOf(a.status) - ORDER.indexOf(b.status));
  return (
    <table className="needs">
      <thead>
        <tr><th scope="col">Need</th><th scope="col">Raised</th><th scope="col">Status</th><th scope="col">Date</th></tr>
      </thead>
      <tbody>
        {rows.map((entry) => {
          const [label, day] = nextDate(entry);
          return (
            <tr key={entry.id}>
              <th scope="row">
                <strong>{needName(entry)}</strong>
                <span>
                  {entry.kind === "Wish" ? `Wish, age ${entry.ageGroup}` : "Demand"}
                  {entry.quantity > 1 && `, ${formatRupees(entry.unitPricePaise)} each`}
                </span>
                {entry.status === "Cancelled" && <span>Any gifts moved to the Santa Fund.</span>}
                {entry.proofKey && (
                  <details>
                    <summary>Delivery proof</summary>
                    <ProofOutcome entry={entry} />
                  </details>
                )}
              </th>
              <td>{entry.status !== "Cancelled" && <Ribbon raisedPaise={entry.amountRaisedPaise} askedPaise={entry.amountAskedPaise} />}</td>
              <td><StatusPill status={entry.status} /></td>
              <td><span className="soft">{label}</span> <span className="nowrap">{formatDay(day)}</span></td>
            </tr>
          );
        })}
      </tbody>
    </table>
  );
}
