import { useState } from "react";
import { Link } from "react-router-dom";
import { Empty, Loading, Trouble } from "../../components/ui";
import { useLoad } from "../../components/useLoad";
import { Hero } from "../../components/winter/Decor";
import { Reindeer } from "../../components/winter/Reindeer";
import { countPhrase } from "../../components/words";
import { backend } from "../../lib/backend";
import { parseRupees } from "../../lib/money";
import { BENEFICIARY_GROUPS, type BeneficiaryGroup } from "../../types/models";
import { BENEFICIARY_GROUP_LABEL } from "../ngo/labels";
import { hasStory, rowToWish } from "./helpers";
import { WishCard } from "./parts";

const unique = (values: (string | undefined)[]) => [...new Set(values.filter((v): v is string => Boolean(v)))].sort((a, b) => a.localeCompare(b, "en", { numeric: true }));

export function Wishes() {
  const { data, error, reload } = useLoad(() => backend.getWishFeed());
  const [group, setGroup] = useState<BeneficiaryGroup | "">("");
  const [age, setAge] = useState("");
  const [city, setCity] = useState("");
  const [direction, setDirection] = useState<"under" | "over">("under");
  const [amount, setAmount] = useState("");
  const [video, setVideo] = useState(false);

  // An amount that doesn't parse (half typed, or letters) doesn't filter anything.
  const limitPaise = amount.trim() ? parseRupees(amount) : null;
  const rows = (data ?? []).filter(
    (r) =>
      (!group || r.beneficiaryGroup === group) &&
      (!age || r.ageGroup === age) &&
      (!city || r.ngoCity === city) &&
      (!limitPaise || (direction === "under" ? r.remainingPaise <= limitPaise : r.remainingPaise >= limitPaise)) &&
      (!video || hasStory({ id: r.entryId, videoKey: r.videoKey })),
  );
  const filtered = Boolean(group || age || city || limitPaise || video);
  const title = data ? countPhrase(data.length, "wish is waiting", "wishes are waiting", "Every wish is funded") : "Wishes";

  return (
    <>
      <Hero title={title} kicker="Be someone's Santa">
        <p>The ones closest to coming true are first.</p>
      </Hero>
      <div className="peek">
        <Reindeer pose="peeking" />
        <form className="pub-filters" aria-label="Filter wishes" onSubmit={(e) => e.preventDefault()}>
          <label>
            Who to help
            <select value={group} onChange={(e) => setGroup(e.target.value as BeneficiaryGroup | "")}>
              <option value="">Everyone</option>
              {BENEFICIARY_GROUPS.map((g) => <option key={g} value={g}>{BENEFICIARY_GROUP_LABEL[g]}</option>)}
            </select>
          </label>
          <label>
            Age group
            <select value={age} onChange={(e) => setAge(e.target.value)}>
              <option value="">Any age</option>
              {unique((data ?? []).map((r) => r.ageGroup)).map((a) => <option key={a}>{a}</option>)}
            </select>
          </label>
          <label>
            City
            <select value={city} onChange={(e) => setCity(e.target.value)}>
              <option value="">Any city</option>
              {unique((data ?? []).map((r) => r.ngoCity)).map((c) => <option key={c}>{c}</option>)}
            </select>
          </label>
          <fieldset className="pub-filter-amount">
            <legend>Wish needs</legend>
            <select aria-label="Up to or at least" value={direction} onChange={(e) => setDirection(e.target.value as "under" | "over")}>
              <option value="under">Up to</option>
              <option value="over">At least</option>
            </select>
            <input aria-label="Amount in rupees" inputMode="decimal" placeholder="₹ any amount" value={amount} onChange={(e) => setAmount(e.target.value)} />
          </fieldset>
          <label className="check">
            <input type="checkbox" checked={video} onChange={(e) => setVideo(e.target.checked)} />
            Has a video story
          </label>
        </form>
      </div>

      {error && <Trouble message={error} onRetry={reload} />}
      {!data && !error && <Loading />}
      {data && rows.length === 0 && (
        <Empty title={filtered ? "No wishes match" : "Every wish is fully funded"}>
          {filtered ? "Try fewer filters." : <>Check back soon, or <Link to="/santa-fund">give to the Santa Fund</Link>.</>}
        </Empty>
      )}
      {rows.length > 0 && (
        <div className="pub-grid pub-rise">
          {rows.map((row) => <WishCard key={row.entryId} wish={rowToWish(row)} />)}
        </div>
      )}
    </>
  );
}
