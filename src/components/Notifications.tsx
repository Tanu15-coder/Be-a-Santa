import { backend } from "../lib/backend";
import { formatDay } from "../lib/dates";
import { useLoad } from "./useLoad";
import { Stitched } from "./winter/Decor";

/**
 * The NGO's latest status updates, written by the notify Lambda from the Entry table's
 * DynamoDB stream. Shows nothing when there are none or they fail to load.
 */
export function Notifications({ limit = 5 }: { limit?: number }) {
  const { data } = useLoad(() => backend.listMyNotifications());
  if (!data?.length) return null;
  return (
    <section className="stack" aria-labelledby="updates">
      <Stitched id="updates">Updates</Stitched>
      <ol className="updates">
        {data.slice(0, limit).map((n) => (
          <li key={n.id}><span className="nowrap">{formatDay(n.createdAt)}</span>{n.text}</li>
        ))}
      </ol>
    </section>
  );
}
