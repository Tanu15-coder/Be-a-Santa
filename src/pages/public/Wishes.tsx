import { useState } from "react";
import { Loading, Notice, PageHeader } from "../../components/ui";
import { useLoad } from "../../components/useLoad";
import { backend } from "../../lib/backend";
import { ITEM_KEYWORDS, type ItemKeyword } from "../../types/models";
import { ITEM_LABEL, rowToWish } from "./helpers";
import { WishCard } from "./parts";

const unique = (values: (string | undefined)[]) => [...new Set(values.filter((v): v is string => Boolean(v)))].sort();

export function Wishes() {
  const { data, error } = useLoad(() => backend.getWishFeed());
  const [age, setAge] = useState("");
  const [keyword, setKeyword] = useState<ItemKeyword | "">("");
  const [city, setCity] = useState("");
  const [small, setSmall] = useState(false);
  const [story, setStory] = useState(false);

  const rows = (data ?? []).filter(
    (r) =>
      (!age || r.ageGroup === age) &&
      (!keyword || r.itemKeyword === keyword) &&
      (!city || r.ngoCity === city) &&
      (!small || r.remainingPaise < 1_000_00) &&
      (!story || Boolean(r.mediaKey)),
  );
  const filtered = Boolean(age || keyword || city || small || story);

  return (
    <>
      <PageHeader title="Wishes">Wishes closest to coming true are first.</PageHeader>
      <form className="pub-filters" aria-label="Filter wishes" onSubmit={(e) => e.preventDefault()}>
        <label>
          Age group
          <select value={age} onChange={(e) => setAge(e.target.value)}>
            <option value="">Any age</option>
            {unique((data ?? []).map((r) => r.ageGroup)).map((a) => <option key={a}>{a}</option>)}
          </select>
        </label>
        <label>
          Item
          <select value={keyword} onChange={(e) => setKeyword(e.target.value as ItemKeyword | "")}>
            <option value="">Any item</option>
            {ITEM_KEYWORDS.map((k) => <option key={k} value={k}>{ITEM_LABEL[k]}</option>)}
          </select>
        </label>
        <label>
          City
          <select value={city} onChange={(e) => setCity(e.target.value)}>
            <option value="">Any city</option>
            {unique((data ?? []).map((r) => r.ngoCity)).map((c) => <option key={c}>{c}</option>)}
          </select>
        </label>
        <label className="check">
          <input type="checkbox" checked={small} onChange={(e) => setSmall(e.target.checked)} />
          Needs under ₹1,000
        </label>
        <label className="check">
          <input type="checkbox" checked={story} onChange={(e) => setStory(e.target.checked)} />
          Has a photo or video
        </label>
      </form>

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
