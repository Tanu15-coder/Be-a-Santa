import { Link } from "react-router-dom";
import { Loading, Notice } from "../../components/ui";
import { useLoad } from "../../components/useLoad";
import { backend } from "../../lib/backend";
import { formatRupees } from "../../lib/money";
import { rowToWish } from "./helpers";
import { WishCard } from "./parts";

const FUNDED_OR_LATER = new Set(["Funded", "Ordered", "Delivered", "Closed"]);

export function Home() {
  const { data, error } = useLoad(async () => {
    const [feed, entries, ngos] = await Promise.all([backend.getWishFeed(), backend.listPublicEntries(), backend.listApprovedNgos()]);
    return { feed, entries, ngos };
  });

  const closest = data
    ? [...data.feed].sort((a, b) => b.amountRaisedPaise / b.amountAskedPaise - a.amountRaisedPaise / a.amountAskedPaise).slice(0, 3)
    : [];
  const stats = data && {
    fulfilled: data.entries.filter((e) => FUNDED_OR_LATER.has(e.status)).length,
    ngos: data.ngos.length,
    given: data.entries.reduce((sum, e) => sum + e.amountRaisedPaise, 0),
  };

  return (
    <div className="pub-home">
      <section className="pub-hero">
        <p className="pub-kicker">Jaipur and Karauli, this winter</p>
        <h1>Be a Santa for someone this winter</h1>
        <p>
          Children, elders and shelters post one thing they need, priced up front. You give any amount, and a photo
          shows you it arrived.
        </p>
        <div className="row">
          <Link className="button" to="/wishes">Fulfil a wish</Link>
          <Link className="button pub-button-light" to="/santa-fund">Give to the Santa Fund</Link>
        </div>
      </section>

      <section aria-labelledby="how">
        <h2 id="how">How it works</h2>
        <ol className="pub-steps">
          <li><strong>An NGO posts one priced need</strong><span>With a price link and the MRP, checked by our team.</span></li>
          <li><strong>You give any amount</strong><span>From ₹1 to the whole thing. 0% fee.</span></li>
          <li><strong>A photo proves it arrived</strong><span>Within 15 days, checked by Amazon Rekognition.</span></li>
        </ol>
      </section>

      {error && <Notice tone="bad">{error}</Notice>}
      {!data && !error && <Loading />}
      {stats && (
        <dl className="pub-stats">
          <div><dt>Needs fully funded</dt><dd>{stats.fulfilled}</dd></div>
          <div><dt>NGOs on board</dt><dd>{stats.ngos}</dd></div>
          <div><dt>Given so far</dt><dd>{formatRupees(stats.given)}</dd></div>
        </dl>
      )}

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

      <section aria-labelledby="trust" className="pub-trust">
        <h2 id="trust">Why you can trust it</h2>
        <ul>
          <li><strong>Price up front.</strong> Every need shows its price, a link to it and the MRP.</li>
          <li><strong>Released only when full.</strong> The NGO gets the money once a need is fully funded, and orders within 3 days.</li>
          <li><strong>Photo proof.</strong> The NGO uploads a delivery photo within 15 days, or it is flagged for review.</li>
          <li><strong>0% fee.</strong> All of your gift goes to the need.</li>
        </ul>
      </section>
    </div>
  );
}
