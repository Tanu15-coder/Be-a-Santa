import { useState } from "react";
import { Link } from "react-router-dom";
import { Empty, Loading, PageHeader, Trouble } from "../../components/ui";
import { useLoad } from "../../components/useLoad";
import { House } from "../../components/winter/House";
import { countPhrase } from "../../components/words";
import { backend } from "../../lib/backend";
import { isOpen } from "../../lib/scores";
import type { NgoType } from "../../types/models";
import { NGO_TYPES } from "../ngo/labels";
import { peopleLine } from "./helpers";

export function Ngos() {
  const { data, error, reload } = useLoad(async () => {
    const [ngos, entries] = await Promise.all([backend.listApprovedNgos(), backend.listPublicEntries()]);
    // Donors only see NGOs they can give to right now. The others keep their own page and dashboard.
    const open = new Set(entries.filter(isOpen).map((e) => e.ngoId));
    return { ngos: ngos.filter((n) => open.has(n.id)), entries };
  });
  const [type, setType] = useState<NgoType | "">("");
  const [city, setCity] = useState("");
  const [only80G, setOnly80G] = useState(false);

  const cities = [...new Set((data?.ngos ?? []).map((n) => n.city))].sort();
  const ngos = (data?.ngos ?? []).filter((n) => (!type || n.type === type) && (!city || n.city === city) && (!only80G || n.has80G));
  const filtered = Boolean(type || city || only80G);

  return (
    <>
      <PageHeader title={data ? countPhrase(data.ngos.length, "NGO you can help", "NGOs you can help", "No NGOs need help right now") : "NGOs"}>
        Every organization here was checked by our team before it could post. A window lights up for each demand completed.
      </PageHeader>
      <form className="pub-filters" aria-label="Filter NGOs" onSubmit={(e) => e.preventDefault()}>
        <label>
          Type
          <select value={type} onChange={(e) => setType(e.target.value as NgoType | "")}>
            <option value="">Any type</option>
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
          80G tax benefit
        </label>
      </form>

      {error && <Trouble message={error} onRetry={reload} />}
      {!data && !error && <Loading />}
      {data && ngos.length === 0 && <Empty title={filtered ? "No NGOs match" : "No open needs"}>{filtered ? "Try fewer filters." : "Every need is funded right now."}</Empty>}
      {data && ngos.length > 0 && (
        <div className="pub-grid pub-rise">
          {ngos.map((ngo) => {
            const open = data.entries.filter((e) => e.ngoId === ngo.id && isOpen(e)).length;
            return (
              <article key={ngo.id} className="ngo-card">
                <House lit={ngo.demandsCompleted} />
                <div className="ngo-card-words">
                  <h3><Link to={`/ngos/${ngo.id}`}>{ngo.name}</Link></h3>
                  <p className="soft">{NGO_TYPES[ngo.type]}, {ngo.city}</p>
                  {ngo.has80G && <p><span className="pub-badge">80G</span></p>}
                </div>
                <p>{ngo.about}</p>
                <p className="pub-small soft">Caring for {peopleLine(ngo)}. {ngo.demandsCompleted} of {ngo.demandsTotal} demands completed.</p>
                <div>
                  <span><b>{open}</b> open {open === 1 ? "need" : "needs"}</span>
                  <Link className="button button-quiet button-small" to={`/ngos/${ngo.id}`}>Visit<span className="sr-only"> {ngo.name}</span></Link>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </>
  );
}
