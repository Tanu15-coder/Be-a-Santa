import { useState } from "react";
import { Link, useParams } from "react-router-dom";
import { Empty, Loading, Ribbon, Trouble } from "../../components/ui";
import { useLoad } from "../../components/useLoad";
import { Stitched } from "../../components/winter/Decor";
import { House } from "../../components/winter/House";
import { ItemArt } from "../../components/winter/ItemArt";
import { backend } from "../../lib/backend";
import { formatRupees } from "../../lib/money";
import { isOpen } from "../../lib/scores";
import type { Entry } from "../../types/models";
import { NGO_TYPES } from "../ngo/labels";
import { entryPath, isDelivered, ITEM_TONE, needName, peopleLine } from "./helpers";
import { EntryPhoto, GivePanel, ProofPhoto, WishCard } from "./parts";

export function NgoPage() {
  const { id = "" } = useParams();
  return <NgoView key={id} id={id} />;
}

function NgoView({ id }: { id: string }) {
  const { data, error, reload } = useLoad(async () => {
    const [ngo, entries] = await Promise.all([backend.getNgo(id), backend.listPublicEntries()]);
    return { ngo, entries: entries.filter((e) => e.ngoId === id) };
  });

  if (!data) return error ? <Trouble message={error} onRetry={reload} /> : <Loading />;
  const { ngo, entries } = data;
  if (!ngo) return <Empty title="We couldn't find this NGO"><Link to="/ngos">See all NGOs</Link></Empty>;

  const demands = entries.filter((e) => e.kind === "Demand" && isOpen(e));
  const wishes = entries.filter((e) => e.kind === "Wish" && isOpen(e));
  const delivered = entries.filter((e) => isDelivered(e) && e.proofKey);

  return (
    <>
      <header className="ngo-top">
        <div className="ngo-top-words">
          <p className="kicker">{NGO_TYPES[ngo.type]}, {ngo.city}</p>
          <h1>{ngo.name}</h1>
          {ngo.has80G && <span className="pub-badge">80G tax benefit</span>}
          {ngo.about && <p>{ngo.about}</p>}
          <p>Caring for {peopleLine(ngo)}. {ngo.demandsCompleted} of {ngo.demandsTotal} demands completed.</p>
        </div>
        <House lit={ngo.demandsCompleted} />
      </header>

      <section aria-labelledby="demands" className="pub-section">
        <Stitched id="demands">Needs for everyone</Stitched>
        {demands.length === 0 && <p className="soft">No open needs right now.</p>}
        {demands.map((d) => <DemandRow key={d.id} entry={d} />)}
      </section>

      <section aria-labelledby="wishes" className="pub-section">
        <Stitched id="wishes">Wishes</Stitched>
        {wishes.length === 0 ? (
          <p className="soft">No open wishes right now.</p>
        ) : (
          <div className="pub-grid">{wishes.map((w) => <WishCard key={w.id} wish={w} />)}</div>
        )}
      </section>

      <section aria-labelledby="delivered" className="pub-section">
        <Stitched id="delivered">Delivered with proof</Stitched>
        {delivered.length === 0 ? (
          <p className="soft">Nothing delivered yet.</p>
        ) : (
          <div className="pub-gallery">
            {delivered.map((e) => (
              <div key={e.id}>
                <h3><Link to={entryPath(e)}>{needName(e)}</Link></h3>
                <ProofPhoto entry={e} />
              </div>
            ))}
          </div>
        )}
      </section>
    </>
  );
}

function DemandRow({ entry: loaded }: { entry: Entry }) {
  const [giving, setGiving] = useState(false);
  const [entry, setEntry] = useState(loaded);
  return (
    <article className="demand-row">
      {entry.mediaKey
        ? <div className="gift-photo"><EntryPhoto mediaKey={entry.mediaKey} itemKeyword={entry.itemKeyword} alt={entry.item} /></div>
        : <div className={`gift-art ${ITEM_TONE[entry.itemKeyword]}`}><ItemArt keyword={entry.itemKeyword} /></div>}
      <div>
        <h3><Link to={entryPath(entry)}>{needName(entry)}</Link></h3>
        <p className="soft">
          {entry.quantity} × {formatRupees(entry.unitPricePaise)}.{" "}
          {entry.priceLink
            ? <a href={entry.priceLink} target="_blank" rel="noreferrer noopener">See the product<span className="sr-only"> (opens a new tab)</span></a>
            : <Link to={entryPath(entry)}>See the product and bill</Link>}
        </p>
      </div>
      <button type="button" className={`button button-small ${giving ? "button-quiet" : ""}`} aria-expanded={giving} onClick={() => setGiving(!giving)}>
        {giving ? "Close" : "Give"}<span className="sr-only"> to {entry.item}</span>
      </button>
      <Ribbon raisedPaise={entry.amountRaisedPaise} askedPaise={entry.amountAskedPaise} />
      {giving && (
        <GivePanel
          target={{ kind: "Entry", entry }}
          onGiven={(result) => setEntry({ ...entry, amountRaisedPaise: result.amountRaisedPaise ?? entry.amountRaisedPaise, status: result.status ?? entry.status })}
        />
      )}
    </article>
  );
}
