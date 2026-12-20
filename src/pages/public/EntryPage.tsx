import { Link, useParams } from "react-router-dom";
import { Empty, Loading, Ribbon, StatusPill, Trouble } from "../../components/ui";
import { useLoad } from "../../components/useLoad";
import { Stitched } from "../../components/winter/Decor";
import { ItemArt } from "../../components/winter/ItemArt";
import { backend } from "../../lib/backend";
import { formatRupees } from "../../lib/money";
import { remainingPaise } from "../../lib/scores";
import { ITEM_TONE, needName } from "./helpers";
import { EntryPhoto, PriceProof, GiftPath, GivePanel, ProofPhoto } from "./parts";

export function EntryPage() {
  const { id = "" } = useParams();
  return <EntryView key={id} id={id} />;
}

function EntryView({ id }: { id: string }) {
  const { data, error, reload } = useLoad(async () => {
    const entry = await backend.getEntry(id);
    return { entry, ngo: entry ? await backend.getNgo(entry.ngoId) : null };
  });

  if (!data) return error ? <Trouble message={error} onRetry={reload} /> : <Loading />;
  const { entry, ngo } = data;
  if (!entry) {
    return (
      <Empty title="We couldn't find this">
        It may have been taken down. <Link to="/wishes">See all wishes</Link>
      </Empty>
    );
  }

  const isWish = entry.kind === "Wish";
  const left = remainingPaise(entry);

  return (
    <div className="pub-entry">
      <div className="pub-entry-main">
        {error && <Trouble message={error} onRetry={reload} />}
        <header className={`need-top ${ITEM_TONE[entry.itemKeyword]}`}>
          <div className="need-top-words">
            <p className="need-from">
              {isWish ? `A wish${entry.ageGroup ? `, age ${entry.ageGroup}` : ""},` : "A need for everyone"} at{" "}
              {ngo ? <Link to={`/ngos/${ngo.id}`}>{ngo.name}</Link> : entry.ngoName}, {entry.ngoCity}
            </p>
            <h1>{needName(entry)}</h1>
            <StatusPill status={entry.status} />
          </div>
          <ItemArt keyword={entry.itemKeyword} />
          <div className="need-top-strip">
            <Ribbon raisedPaise={entry.amountRaisedPaise} askedPaise={entry.amountAskedPaise} />
            {left > 0 && <p className="need-left"><b>{formatRupees(left)}</b> still needed</p>}
          </div>
        </header>

        {entry.fundedAt && (
          <section className="panel-plain" aria-labelledby="progress">
            <Stitched id="progress">Where it is now</Stitched>
            <GiftPath entry={entry} />
            <ProofPhoto entry={entry} />
          </section>
        )}

        <div className="need-more">
          <section className="price-tag" aria-label="Price">
            <p className="kicker">The price tag</p>
            <p className="price-total">{formatRupees(entry.amountAskedPaise)}</p>
            <dl className="facts">
              <dt>Price</dt><dd>{entry.quantity} × {formatRupees(entry.unitPricePaise)}</dd>
              <dt>{entry.priceLink ? "MRP" : "Shop price"}</dt><dd>{formatRupees(entry.mrpPaise)} each</dd>
            </dl>
            {entry.priceLink && <a href={entry.priceLink} target="_blank" rel="noreferrer noopener">See the product<span className="sr-only"> (opens a new tab)</span></a>}
            <PriceProof entry={entry} />
          </section>
          {(entry.story || entry.mediaKey) && (
            <section className="need-story" aria-label="Story">
              {entry.mediaKey && <EntryPhoto big mediaKey={entry.mediaKey} itemKeyword={entry.itemKeyword} alt={entry.item} />}
              {entry.story && <p>{entry.story}</p>}
              {entry.personKey && <EntryPhoto big optional mediaKey={entry.personKey} itemKeyword={entry.itemKeyword} alt={`${entry.beneficiaryFirstName}'s photo`} />}
              {entry.videoKey && <EntryPhoto big optional mediaKey={entry.videoKey} itemKeyword={entry.itemKeyword} alt={`${entry.beneficiaryFirstName}'s video story`} />}
            </section>
          )}
        </div>
      </div>
      <aside className="pub-entry-side">
        <GivePanel target={{ kind: "Entry", entry }} onGiven={() => void reload()} />
      </aside>
    </div>
  );
}
