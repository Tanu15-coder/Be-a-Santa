import { Link } from "react-router-dom";
import { useAuth } from "../../auth/context";
import { Notifications } from "../../components/Notifications";
import { Loading, Notice, PageHeader, StatusPill } from "../../components/ui";
import { useLoad } from "../../components/useLoad";
import { backend, type Donation, type FundLedgerRow } from "../../lib/backend";
import { formatDay } from "../../lib/dates";
import { formatRupees } from "../../lib/money";
import type { Entry } from "../../types/models";
import { entryPath, entryTitle } from "../public/helpers";
import { Timeline } from "../public/parts";
import "../public/public.css";

const DELIVERED = new Set(["Delivered", "Closed"]);

export function MyGifts() {
  const { user } = useAuth();
  const { data, error } = useLoad(async () => {
    const [donations, entries, ledger] = await Promise.all([
      backend.listMyDonations(),
      backend.listPublicEntries(),
      backend.listFundLedger(),
    ]);
    return {
      donations: [...donations].filter((d) => d.status === "Paid").sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
      entries: new Map(entries.map((e) => [e.id, e])),
      payouts: ledger.filter((r) => r.type === "Payout").slice(0, 3),
    };
  });

  if (error) return <Notice tone="bad">{error}</Notice>;
  if (!data) return <Loading />;

  const helped = new Set(data.donations.filter((d) => d.entryId).map((d) => d.entryId));
  const delivered = [...helped].filter((id) => DELIVERED.has(data.entries.get(id!)?.status ?? "")).length;
  const total = data.donations.reduce((sum, d) => sum + d.amountPaise, 0);

  return (
    <>
      <PageHeader tone="berry" title={`${user?.name ?? "Your"}'s gifts`} action={<Link className="button pub-button-gold" to="/wishes">Fulfil another wish</Link>}>
        Every gift, where it is now, and the delivery photo once it arrives.
      </PageHeader>

      <Notifications />

      {data.donations.length === 0 ? (
        <Notice title="No gifts yet">
          Pick a wish and be someone's Santa. <Link to="/wishes">See wishes</Link>
        </Notice>
      ) : (
        <>
          <dl className="pub-stats">
            <div><dt>Given so far</dt><dd>{formatRupees(total)}</dd></div>
            <div><dt>Wishes and needs helped</dt><dd>{helped.size}</dd></div>
            <div><dt>Delivered with photo</dt><dd>{delivered}</dd></div>
          </dl>
          <ul className="stack pub-gifts">
            {data.donations.map((d) => (
              <li key={d.id}>
                <Gift donation={d} entry={d.entryId ? data.entries.get(d.entryId) : undefined} payouts={data.payouts} />
              </li>
            ))}
          </ul>
        </>
      )}
    </>
  );
}

function Gift({ donation, entry, payouts }: { donation: Donation; entry?: Entry; payouts: FundLedgerRow[] }) {
  const fund = donation.target === "SantaFund";
  const title = fund ? "Santa Fund" : entry ? entryTitle(entry) : (donation.entryLabel ?? "A need");
  return (
    <details className="pub-gift">
      <summary>
        <span className="pub-gift-what">
          <strong>{title}</strong>
          <span className="soft pub-small">
            {fund ? "Pooled in the Santa Fund" : entry ? `${entry.kind === "Wish" ? entry.item + ", " : ""}${entry.ngoName}` : donation.entryLabel}
          </span>
        </span>
        <strong>{formatRupees(donation.amountPaise)}</strong>
        <span className="soft pub-small">{formatDay(donation.createdAt)}</span>
        {entry && <StatusPill status={entry.status} />}
      </summary>
      <div className="pub-gift-body">
        {fund && (
          <>
            <p>Your gift is pooled with others and pays for needs from the top of the leaderboard.</p>
            {payouts.length > 0 ? (
              <ul className="pub-list">
                {payouts.map((p) => (
                  <li key={p.id}>
                    <span>{p.entryId ? <Link to={`/needs/${p.entryId}`}>{p.note}</Link> : p.note}</span>
                    <strong>{formatRupees(p.amountPaise)}</strong>
                    <span className="soft">{formatDay(p.day)}</span>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="soft">The fund's next payout runs tonight.</p>
            )}
          </>
        )}
        {entry && (
          <>
            <Timeline entry={entry} givenOn={donation.createdAt} />
            <Link to={entryPath(entry)}>Open this {entry.kind === "Wish" ? "wish" : "need"}</Link>
          </>
        )}
        {!fund && !entry && <p className="soft">This need is no longer listed.</p>}
      </div>
    </details>
  );
}
