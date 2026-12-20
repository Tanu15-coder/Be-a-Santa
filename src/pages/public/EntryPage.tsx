import { Link, useParams } from "react-router-dom";
import { Loading, Notice, Ribbon, StatusPill, StoredFile } from "../../components/ui";
import { useLoad } from "../../components/useLoad";
import { backend } from "../../lib/backend";
import { formatRupees } from "../../lib/money";
import { remainingPaise } from "../../lib/scores";
import { entryTitle } from "./helpers";
import { EntryPhoto, GivePanel, Timeline } from "./parts";

/** One wish (/wishes/:id) or one NGO demand (/needs/:id). */
export function EntryPage() {
  const { id = "" } = useParams();
  // A new id loads afresh.
  return <EntryView key={id} id={id} />;
}

function EntryView({ id }: { id: string }) {
  const { data, error, reload } = useLoad(async () => {
    const entry = await backend.getEntry(id);
    return { entry, ngo: entry ? await backend.getNgo(entry.ngoId) : null };
  });

  if (error) return <Notice tone="bad">{error}</Notice>;
  if (!data) return <Loading />;
  const { entry, ngo } = data;
  if (!entry) {
    return (
      <Notice title="We couldn't find this">
        It may have been taken down. <Link to="/wishes">See all wishes</Link>
      </Notice>
    );
  }

  const isWish = entry.kind === "Wish";
  const left = remainingPaise(entry);
  const started = Boolean(entry.fundedAt);

  return (
    <div className="pub-entry">
      <div className="pub-entry-main">
        <EntryPhoto big mediaKey={entry.mediaKey} itemKeyword={entry.itemKeyword} alt={isWish ? `${entry.beneficiaryFirstName}'s photo` : entry.item} />
        <div className="tag-head">
          <div>
            <p className="pub-kicker">{isWish ? "A wish" : `A need for everyone at ${entry.ngoName}`}</p>
            <h1>{entryTitle(entry)}</h1>
          </div>
          <StatusPill status={entry.status} />
        </div>
        {isWish && <p className="pub-item">{entry.item}</p>}
        {entry.story && <p className="pub-story-big">{entry.story}</p>}
        {isWish && entry.videoKey && <StoredFile fileKey={entry.videoKey} label={`${entry.beneficiaryFirstName}'s video story`} />}

        <dl className="facts">
          <dt>Price</dt>
          <dd>
            {entry.quantity} × {formatRupees(entry.unitPricePaise)} = <strong>{formatRupees(entry.amountAskedPaise)}</strong>
          </dd>
          <dt>MRP</dt>
          <dd>{formatRupees(entry.mrpPaise)} each</dd>
          <dt>Price proof</dt>
          <dd>
            <a href={entry.priceLink} target="_blank" rel="noreferrer noopener">See the item<span className="sr-only"> (opens a new tab)</span></a>
          </dd>
          <dt>From</dt>
          <dd>{ngo ? <Link to={`/ngos/${ngo.id}`}>{ngo.name}</Link> : entry.ngoName}, {entry.ngoCity}</dd>
        </dl>

        <Ribbon raisedPaise={entry.amountRaisedPaise} askedPaise={entry.amountAskedPaise} />
        {left > 0 && <p><strong>{formatRupees(left)}</strong> still needed.</p>}

        {started && (
          <section aria-labelledby="progress">
            <h2 id="progress">Where it is now</h2>
            <Timeline entry={entry} />
          </section>
        )}
      </div>
      <aside className="pub-entry-side">
        <GivePanel target={{ kind: "Entry", entry }} onGiven={() => void reload()} />
      </aside>
    </div>
  );
}
