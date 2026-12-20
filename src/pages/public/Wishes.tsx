import { useState } from "react";
import { Loading, Notice, PageHeader } from "../../components/ui";
import { useLoad } from "../../components/useLoad";
import { backend } from "../../lib/backend";
import { parseRupees } from "../../lib/money";
import { BENEFICIARY_GROUPS, type BeneficiaryGroup } from "../../types/models";
import { BENEFICIARY_GROUP_LABEL } from "../ngo/labels";
import { rowToWish } from "./helpers";
import { WishCard } from "./parts";

const unique = (values: (string | undefined)[]) => [...new Set(values.filter((v): v is string => Boolean(v)))].sort();

export function Wishes() {
  const { data, error } = useLoad(() => backend.getWishFeed());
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
      (!video || Boolean(r.videoKey)),
  );
  const filtered = Boolean(group || age || city || limitPaise || video);

  return (
    <>
      <PageHeader title="Wishes" tone="gold"
        extra={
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
            <legend>Still needed</legend>
            <select aria-label="Up to or at least" value={direction} onChange={(e) => setDirection(e.target.value as "under" | "over")}>
              <option value="under">Up to</option>
              <option value="over">At least</option>
            </select>
            <input
              aria-label="Amount in rupees" inputMode="decimal" placeholder="₹ any amount"
              value={amount} onChange={(e) => setAmount(e.target.value)}
            />
          </fieldset>
          <label className="check">
            <input type="checkbox" checked={video} onChange={(e) => setVideo(e.target.checked)} />
            Has a video story
          </label>
        </form>
        }
      >
        Wishes closest to coming true are first.
      </PageHeader>

      {error && <Notice tone="bad">{error}</Notice>}
      {!data && !error && <Loading />}
      {data && rows.length === 0 && (
        <Notice title={filtered ? "No wishes match" : "Every wish is fully funded"}>
          {filtered ? "Try fewer filters." : "Check back soon, or give to the Santa Fund."}
        </Notice>
      )}
      <div className="pub-grid">
        {rows.map((row) => <WishCard key={row.entryId} wish={rowToWish(row)} />)}
      </div>
    </>
  );
}
