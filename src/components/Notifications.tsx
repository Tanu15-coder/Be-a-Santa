import { useLoad } from "./useLoad";
import { backend } from "../lib/backend";
import { formatDay } from "../lib/dates";

/**
 * The latest status updates for the logged-in donor or NGO, written by the notify Lambda
 * from the Entry table's DynamoDB stream. Shows nothing when there are none, and never
 * blocks the page it sits on if they fail to load.
 */
export function Notifications({ limit = 5 }: { limit?: number }) {
  const { data } = useLoad(() => backend.listMyNotifications());
  if (!data?.length) return null;
  return (
    <section className="stack" aria-label="Updates">
      <h2>Updates</h2>
      <ul className="stack">
        {data.slice(0, limit).map((n) => (
          <li key={n.id} className="row">
            <span>{n.text}</span>
            <span className="soft">{formatDay(n.createdAt)}</span>
          </li>
        ))}
      </ul>
    </section>
  );
}
