import { useState } from "react";
import { Link } from "react-router-dom";
import { Loading, Notice, PageHeader } from "../../components/ui";
import { useLoad } from "../../components/useLoad";
import { backend } from "../../lib/backend";
import { isOpen } from "../../lib/scores";
import type { NgoType } from "../../types/models";
import { NGO_TYPES } from "../ngo/labels";
import { peopleLine } from "./helpers";

export function Ngos() {
  const { data, error } = useLoad(async () => {
    const [ngos, entries] = await Promise.all([backend.listApprovedNgos(), backend.listPublicEntries()]);
    return { ngos, entries };
  });
  const [type, setType] = useState<NgoType | "">("");
  const [city, setCity] = useState("");
  const [only80G, setOnly80G] = useState(false);

  const cities = [...new Set((data?.ngos ?? []).map((n) => n.city))].sort();
  const ngos = (data?.ngos ?? []).filter((n) => (!type || n.type === type) && (!city || n.city === city) && (!only80G || n.has80G));

  return (
    <>
      <PageHeader title="NGOs" tone="pine"
        extra={
        <form className="pub-filters" aria-label="Filter NGOs" onSubmit={(e) => e.preventDefault()}>
          <label>
            Who they care for
            <select value={type} onChange={(e) => setType(e.target.value as NgoType | "")}>
              <option value="">Everyone</option>
              {Object.entries(NGO_TYPES).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
            </select>
          </label>
          <label>
            City
            <select value={city} onChange={(e) => setCity(e.target.value)}>
              <option value="">Any city</option>
              {cities.map((c) => <option key={c}>{c}</option>)}
            </select>
          </label>
          <label className="check">
            <input type="checkbox" checked={only80G} onChange={(e) => setOnly80G(e.target.checked)} />
            Gives 80G tax receipts
          </label>
        </form>
        }
      >
        Every organization here was checked by our team before it could post.
      </PageHeader>

      {error && <Notice tone="bad">{error}</Notice>}
      {!data && !error && <Loading />}
      {data && ngos.length === 0 && <Notice title="No NGOs match">Try fewer filters.</Notice>}
      <div className="pub-grid">
        {ngos.map((ngo) => {
          const open = data!.entries.filter((e) => e.ngoId === ngo.id && isOpen(e)).length;
          return (
            <article key={ngo.id} className="pub-card pub-card-pad">
              <div className="tag-head">
                <h3><Link to={`/ngos/${ngo.id}`}>{ngo.name}</Link></h3>
                {ngo.has80G && <span className="pub-badge">80G</span>}
              </div>
              <p className="soft">{NGO_TYPES[ngo.type]}, {ngo.city}</p>
              <p>{ngo.about}</p>
              <p className="pub-small">Caring for {peopleLine(ngo)}</p>
              <p className="pub-small">
                {ngo.demandsCompleted} of {ngo.demandsTotal} demands completed · {open} open {open === 1 ? "need" : "needs"}
              </p>
            </article>
          );
        })}
      </div>
    </>
  );
}
