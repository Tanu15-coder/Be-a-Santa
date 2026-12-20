import { useState } from "react";
import { Link, useParams } from "react-router-dom";
import { Loading, Notice, Ribbon } from "../../components/ui";
import { useLoad } from "../../components/useLoad";
import { backend } from "../../lib/backend";
import { formatDay } from "../../lib/dates";
import { formatRupees } from "../../lib/money";
import { isOpen } from "../../lib/scores";
import type { Entry } from "../../types/models";
import { NGO_TYPES } from "../ngo/labels";
import { entryTitle, peopleLine } from "./helpers";
import { EntryPhoto, GivePanel, WishCard } from "./parts";

export function NgoPage() {
  const { id = "" } = useParams();
  // A new id loads afresh.
  return <NgoView key={id} id={id} />;
}

function NgoView({ id }: { id: string }) {
  const { data, error } = useLoad(async () => {
    const [ngo, entries] = await Promise.all([backend.getNgo(id), backend.listPublicEntries()]);
    return { ngo, entries: entries.filter((e) => e.ngoId === id) };
  });

  if (error) return <Notice tone="bad">{error}</Notice>;
  if (!data) return <Loading />;
  const { ngo, entries } = data;
  if (!ngo) {
    return (
      <Notice title="We couldn't find this NGO">
        <Link to="/ngos">See all NGOs</Link>
      </Notice>
    );
  }

  const demands = entries.filter((e) => e.kind === "Demand" && isOpen(e));
  const wishes = entries.filter((e) => e.kind === "Wish" && isOpen(e));
  const delivered = entries.filter((e) => (e.status === "Delivered" || e.status === "Closed") && e.proofKey);

  return (
    <div className="stack pub-ngo">
      <header className="pub-ngo-head">
        <p className="pub-kicker">{NGO_TYPES[ngo.type]}, {ngo.city}</p>
        <div className="tag-head">
          <h1>{ngo.name}</h1>
          {ngo.has80G && <span className="pub-badge">80G tax benefit</span>}
        </div>
        {ngo.about && <p>{ngo.about}</p>}
        <p className="soft">
          Caring for {peopleLine(ngo)} · {ngo.demandsCompleted} of {ngo.demandsTotal} demands completed
        </p>
      </header>

      <section aria-labelledby="demands" className="stack">
        <h2 id="demands">Open needs</h2>
        {demands.length === 0 && <p className="soft">No open needs right now.</p>}
        {demands.map((d) => <DemandRow key={d.id} entry={d} />)}
      </section>

      <section aria-labelledby="wishes" className="stack">
        <h2 id="wishes">Wishes from {ngo.name}</h2>
        {wishes.length === 0 && <p className="soft">No open wishes right now.</p>}
        <div className="pub-grid">
          {wishes.map((w) => <WishCard key={w.id} wish={w} />)}
        </div>
      </section>

      <section aria-labelledby="delivered" className="stack">
        <h2 id="delivered">Delivered with proof</h2>
        {delivered.length === 0 && <p className="soft">Nothing delivered yet.</p>}
        <div className="pub-gallery">
          {delivered.map((e) => (
            <figure key={e.id}>
              <EntryPhoto mediaKey={e.proofKey} itemKeyword={e.itemKeyword} alt={`Delivery photo: ${e.item}`} />
              <figcaption>
                <strong>{entryTitle(e)}</strong>
                {e.kind === "Wish" && <> · {e.item}</>}
                {e.deliveredAt && <span className="soft"> · {formatDay(e.deliveredAt)}</span>}
              </figcaption>
            </figure>
          ))}
        </div>
      </section>
    </div>
  );
}

/** Keeps its own copy after a gift, so the thank-you stays on screen even when the gift fills it. */
function DemandRow({ entry: loaded }: { entry: Entry }) {
  const [giving, setGiving] = useState(false);
  const [entry, setEntry] = useState(loaded);
  return (
    <article className="tag">
      <div className="tag-head">
        <div>
          <h3><Link to={`/needs/${entry.id}`}>{entryTitle(entry)}</Link></h3>
          <p className="tag-meta">
            {entry.quantity} × {formatRupees(entry.unitPricePaise)} ·{" "}
            <a href={entry.priceLink} target="_blank" rel="noreferrer noopener">price proof<span className="sr-only"> (opens a new tab)</span></a>
          </p>
        </div>
        <button type="button" className="button button-small" aria-expanded={giving} onClick={() => setGiving(!giving)}>
          {giving ? "Close" : "Give"}<span className="sr-only"> to {entry.item}</span>
        </button>
      </div>
      <Ribbon raisedPaise={entry.amountRaisedPaise} askedPaise={entry.amountAskedPaise} />
      {giving && <GivePanel target={{ kind: "Entry", entry }} onGiven={(r) => setEntry({ ...entry, amountRaisedPaise: r.amountRaisedPaise ?? entry.amountRaisedPaise, status: r.status ?? entry.status })} />}
    </article>
  );
}
