import { Link } from "react-router-dom";
import { useAuth } from "../../auth/context";
import { Empty, Loading, Ribbon, StatusPill, Trouble } from "../../components/ui";
import { useLoad } from "../../components/useLoad";
import { CountUp, Hero, Speech, Stitched } from "../../components/winter/Decor";
import { ItemArt } from "../../components/winter/ItemArt";
import { Santa } from "../../components/winter/Santa";
import { countPhrase } from "../../components/words";
import { backend, type Donation, type FundLedgerRow } from "../../lib/backend";
import { formatDay } from "../../lib/dates";
import { formatRupees } from "../../lib/money";
import type { Entry } from "../../types/models";
import { entryPath, isDelivered, ITEM_TONE, needName } from "../public/helpers";
import { GiftPath, ProofPhoto } from "../public/parts";
import "../public/public.css";

interface Update {
  id: string;
  day: string;
  order: number;
  text: string;
  to: string;
}

function groupByNeed(donations: Donation[]): Donation[][] {
  const groups = new Map<string, Donation[]>();
  for (const donation of donations) {
    const key = donation.target === "SantaFund" ? "fund" : (donation.entryId ?? donation.id);
    groups.set(key, [...(groups.get(key) ?? []), donation]);
  }
  return [...groups.values()];
}

function updatesFor(entries: Entry[], payouts: FundLedgerRow[], gaveToFund: boolean): Update[] {
  const updates: Update[] = [];
  for (const entry of entries) {
    const name = needName(entry);
    const add = (order: number, day: string | undefined, text: string) => {
      if (day) updates.push({ id: `${entry.id}-${order}`, day: day.slice(0, 10), order, text, to: entryPath(entry) });
    };
    add(1, entry.fundedAt, `${name}: fully funded`);
    add(2, entry.orderedAt, `${name}: ordered by ${entry.ngoName}`);
    add(3, entry.deliveredAt, `${name}: arrived, with a photo`);
  }
  if (gaveToFund) {
    for (const row of payouts) {
      updates.push({
        id: row.id, day: row.day, order: 0, text: `The Santa Fund paid ${formatRupees(row.amountPaise)} for ${row.note ?? "a need"}`,
        to: row.entryId ? `/needs/${row.entryId}` : "/santa-fund",
      });
    }
  }
  return updates.sort((a, b) => b.day.localeCompare(a.day) || b.order - a.order).slice(0, 9);
}

const sumOf = (donations: Donation[]) => donations.reduce((sum, d) => sum + d.amountPaise, 0);

function GivenLine({ gifts }: { gifts: Donation[] }) {
  return (
    <p>
      You gave <b>{formatRupees(sumOf(gifts))}</b>
      {gifts.length > 1 ? ` in ${gifts.length} gifts, the last on ` : " on "}
      <span className="nowrap">{formatDay(gifts[0].createdAt)}</span>
    </p>
  );
}

function NeedGift({ gifts, entry }: { gifts: Donation[]; entry?: Entry }) {
  if (!entry) {
    return (
      <article className="gift tone-snow">
        <h3>{gifts[0].entryLabel ?? "A need"}</h3>
        <GivenLine gifts={gifts} />
        <p>This need is no longer listed.</p>
      </article>
    );
  }
  return (
    <article className="gift tone-snow">
      <div className="gift-head">
        <div className={`gift-art ${ITEM_TONE[entry.itemKeyword]}`}><ItemArt keyword={entry.itemKeyword} /></div>
        <div className="gift-words">
          <h3><Link to={entryPath(entry)}>{needName(entry)}</Link></h3>
          <p className="soft">{entry.ngoName}, {entry.ngoCity}</p>
          <GivenLine gifts={gifts} />
        </div>
        <StatusPill status={entry.status} />
      </div>
      {!entry.fundedAt && <Ribbon raisedPaise={entry.amountRaisedPaise} askedPaise={entry.amountAskedPaise} />}
      <GiftPath entry={entry} givenOn={gifts[gifts.length - 1].createdAt} />
      <ProofPhoto entry={entry} />
    </article>
  );
}

function FundGift({ gifts, payouts }: { gifts: Donation[]; payouts: FundLedgerRow[] }) {
  return (
    <article className="gift tone-marigold">
      <h3><Link to="/santa-fund">The Santa Fund</Link></h3>
      <GivenLine gifts={gifts} />
      <p>Pooled with other gifts to pay for needs from the top of the leaderboard.</p>
      {payouts.length > 0 ? (
        <ul className="pub-list">
          {payouts.slice(0, 3).map((p) => (
            <li key={p.id}>
              <span>{p.entryId ? <Link to={`/needs/${p.entryId}`}>{p.note}</Link> : p.note}</span>
              <strong>{formatRupees(p.amountPaise)}</strong>
              <span className="nowrap">{formatDay(p.day)}</span>
            </li>
          ))}
        </ul>
      ) : (
        <p>The fund's next payout runs tonight.</p>
      )}
    </article>
  );
}

export function MyGifts() {
  const { user } = useAuth();
  const { data, error, reload } = useLoad(async () => {
    const [donations, entries, ledger] = await Promise.all([
      backend.listMyDonations(),
      backend.listPublicEntries(),
      backend.listFundLedger(),
    ]);
    return {
      donations: [...donations].filter((d) => d.status === "Paid").sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
      entries: new Map(entries.map((e) => [e.id, e])),
      payouts: ledger.filter((r) => r.type === "Payout"),
    };
  });

  if (!data) return error ? <Trouble message={error} onRetry={reload} /> : <Loading />;

  const groups = groupByNeed(data.donations);
  const helped = groups.map(([first]) => data.entries.get(first.entryId ?? "")).filter((e): e is Entry => Boolean(e));
  const needs = groups.filter(([first]) => first.target === "Entry").length;
  const arrived = helped.filter(isDelivered).length;
  const updates = updatesFor(helped, data.payouts, groups.some(([first]) => first.target === "SantaFund"));
  const headline = needs === 0
    ? data.donations.length ? "Your gift is in Santa's sack" : "Your first gift is waiting"
    : `You're helping with ${countPhrase(needs, "need", "needs", "").toLowerCase()}`;

  return (
    <>
      <Hero
        tone="berry"
        snow
        kicker={`${user?.name ?? "Your"}'s gifts`}
        title={headline}
        art={<><Speech>{data.donations.length ? `Thank you, ${user?.name ?? "Santa"}!` : "Shall we start?"}</Speech><Santa pose="gift" /></>}
      >
        {data.donations.length > 0 && (
          <p className="fund-balance">
            <strong><CountUp paise={sumOf(data.donations)} /></strong>
            <span>given so far. {countPhrase(arrived, "gift has arrived", "gifts have arrived", "Nothing has arrived yet")}.</span>
          </p>
        )}
        <Link className="button pub-button-light" to="/wishes">{data.donations.length ? "Fulfil another wish" : "Find a wish"}</Link>
      </Hero>

      {error && <Trouble message={error} onRetry={reload} />}
      {data.donations.length === 0 ? (
        <Empty title="No gifts yet">Pick a wish and be someone's Santa. <Link to="/wishes">See wishes</Link></Empty>
      ) : (
        <div className="pub-entry">
          <section className="pub-entry-main" aria-labelledby="gifts">
            <Stitched id="gifts">Where your gifts are</Stitched>
            {groups.map((gifts) =>
              gifts[0].target === "SantaFund" ? (
                <FundGift key="fund" gifts={gifts} payouts={data.payouts} />
              ) : (
                <NeedGift key={gifts[0].entryId ?? gifts[0].id} gifts={gifts} entry={data.entries.get(gifts[0].entryId ?? "")} />
              ),
            )}
          </section>
          <aside className="pub-entry-side" aria-labelledby="updates">
            <Stitched id="updates">Updates</Stitched>
            {updates.length === 0 ? (
              <p>News about your gifts will show up here.</p>
            ) : (
              <ol className="updates">
                {updates.map((u) => (
                  <li key={u.id}><span className="nowrap">{formatDay(u.day)}</span><Link to={u.to}>{u.text}</Link></li>
                ))}
              </ol>
            )}
          </aside>
        </div>
      )}
    </>
  );
}
