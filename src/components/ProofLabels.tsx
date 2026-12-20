import { proofCheck } from "../lib/proof";
import type { Entry } from "../types/models";

export function ProofLabels({ entry }: { entry: Pick<Entry, "itemKeyword" | "proofLabels" | "proofCheck"> }) {
  const labels = entry.proofLabels ?? [];
  if (entry.proofCheck === "Manual" && labels.length === 0) return null;
  return (
    <div>
      <p>Amazon Rekognition looked for <strong>{entry.itemKeyword}</strong> and saw:</p>
      <ul className="labels">
        {labels.length === 0 && <li>Nothing it recognized</li>}
        {labels.map((label) => {
          const match = proofCheck(entry.itemKeyword, [label]) === "Match";
          return <li key={label} data-match={match}>{label}{match && <span className="label-match"> matches</span>}</li>;
        })}
      </ul>
    </div>
  );
}
