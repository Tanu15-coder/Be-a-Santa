import { Link } from "react-router-dom";
import { Loading, Notice } from "../../components/ui";
import { useLoad } from "../../components/useLoad";
import { backend } from "../../lib/backend";
import { formatRupees } from "../../lib/money";
import { ITEM_ART, rowToWish } from "./helpers";
import { WishCard } from "./parts";

const FUNDED_OR_LATER = new Set(["Funded", "Ordered", "Delivered", "Closed"]);

export function Home() {
  const { data, error } = useLoad(async () => {
    const [feed, entries, ngos, fund] = await Promise.all([
      backend.getWishFeed(),
      backend.listPublicEntries(),
      backend.listApprovedNgos(),
      backend.getFundState(),
    ]);
    return { feed, entries, ngos, fund };
  });

  const closest = data
    ? [...data.feed].sort((a, b) => b.amountRaisedPaise / b.amountAskedPaise - a.amountRaisedPaise / a.amountAskedPaise).slice(0, 3)
    : [];
  const line = data?.feed.slice(0, 5) ?? [];
  const stats = data && {
    fulfilled: data.entries.filter((e) => FUNDED_OR_LATER.has(e.status)).length,
    ngos: data.ngos.length,
    given: data.entries.reduce((sum, e) => sum + e.amountRaisedPaise, 0),
  };

  return (
    <div className="pub-home">
      <section className="pub-band pub-hero">
        <div className="pub-band-inner pub-hero-text">
          <p className="pub-kicker">This winter, across India</p>
          <h1>Be a Santa for someone this winter</h1>
          <p>
            Children, elders and shelters post one thing they need, priced up front. You give any amount, and a photo
            shows you it arrived.
          </p>
          <div className="row">
            <Link className="button" to="/wishes">Fulfil a wish</Link>
            <Link className="button pub-button-light" to="/santa-fund">Give to the Santa Fund</Link>
          </div>
        </div>
        {line.length > 0 && (
          <ul className="pub-line" aria-label="Wishes on the line">
            {line.map((w) => (
              <li key={w.entryId}>
                <Link to={`/wishes/${w.entryId}`}>
                  <img src={ITEM_ART[w.itemKeyword].src} alt="" />
                  <span className="pub-line-tag">
                    <strong>{formatRupees(w.remainingPaise)} to go</strong>
                    <span>{w.item}</span>
                    <small>{w.beneficiaryFirstName ?? w.ngoName}{w.ageGroup && `, ${w.ageGroup}`}</small>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section aria-labelledby="how">
        <h2 id="how">How it works</h2>
        <ol className="pub-steps pub-steps-color">
          <li><strong>An NGO posts one priced need</strong><span>With a price link and the MRP, checked by our team.</span></li>
          <li><strong>You give any amount</strong><span>From ₹1 to the whole thing. 0% fee.</span></li>
          <li><strong>A photo proves it arrived</strong><span>Within 15 days, checked by Amazon Rekognition.</span></li>
        </ol>
      </section>

      {error && <Notice tone="bad">{error}</Notice>}
      {!data && !error && <Loading />}

      {closest.length > 0 && (
        <section aria-labelledby="closest">
          <div className="pub-section-head">
            <h2 id="closest">Almost there</h2>
            <Link to="/wishes">See all wishes</Link>
          </div>
          <div className="pub-grid">
            {closest.map((row) => <WishCard key={row.entryId} wish={rowToWish(row)} />)}
          </div>
        </section>
      )}

      {stats && (
        <section className="pub-band pub-band-gold" aria-label="So far">
          <dl className="pub-band-inner pub-bigstats">
            <div><dd>{stats.fulfilled}</dd><dt>needs fully funded</dt></div>
            <div><dd>{stats.ngos}</dd><dt>NGOs on board</dt></div>
            <div><dd>{formatRupees(stats.given)}</dd><dt>given so far</dt></div>
          </dl>
        </section>
      )}

      {data && (
        <section className="pub-band pub-band-berry" aria-labelledby="fund">
          <div className="pub-band-inner pub-fund-cta">
            <div className="stack">
              <h2 id="fund">Don’t know whom to help?</h2>
              <p>Give to the Santa Fund, and every day it fully pays for the NGO needs that are least met.</p>
              <div><Link className="button pub-button-gold" to="/santa-fund">Give to the Santa Fund</Link></div>
            </div>
            <div className="pub-fund-card">
              <span>In the fund now</span>
              <strong>{formatRupees(data.fund.balancePaise)}</strong>
              <Link to="/leaderboard">See which needs it pays for next</Link>
            </div>
          </div>
        </section>
      )}

      <section aria-labelledby="trust">
        <h2 id="trust">Why you can trust it</h2>
        <ul className="pub-trust">
          <li><b>MRP</b><strong>Price up front</strong><span>Every need shows its price, a link to it and the MRP.</span></li>
          <li><b>3 days</b><strong>Released only when full</strong><span>The NGO gets the money once a need is fully funded, and orders within 3 days.</span></li>
          <li><b>15 days</b><strong>Photo proof</strong><span>The NGO uploads a delivery photo within 15 days, or it is flagged for review.</span></li>
          <li><b>0%</b><strong>No fee</strong><span>All of your gift goes to the need.</span></li>
        </ul>
      </section>
    </div>
  );
}
