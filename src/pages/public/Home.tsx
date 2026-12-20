import { useEffect, useState, type PointerEvent } from "react";
import { Link } from "react-router-dom";
import { Loading, Trouble } from "../../components/ui";
import { useLoad } from "../../components/useLoad";
import { CountUp, DropHeadline, Stitched } from "../../components/winter/Decor";
import { currentMotion, usePauseOffscreen } from "../../components/winter/effects";
import { Lane } from "../../components/winter/Lane";
import { Santa } from "../../components/winter/Santa";
import { SleighTeam } from "../../components/winter/Sleigh";
import { Snow } from "../../components/winter/Snow";
import { backend } from "../../lib/backend";
import { DEMAND_WEIGHTS } from "../../lib/scores";
import { isDelivered, needName, rowToWish } from "./helpers";
import { GiftPath, ProofPhoto, WishCard } from "./parts";

const FUNDED_OR_LATER = new Set(["Funded", "Ordered", "Delivered", "Closed"]);

export function Home() {
  const scene = usePauseOffscreen<HTMLElement>();
  const [splats, setSplats] = useState<{ id: number; x: number; y: number }[]>([]);

  useEffect(() => {
    const node = scene.current;
    if (!node) return;
    let frame = 0;
    const drift = (event: globalThis.PointerEvent) => {
      if (event.pointerType !== "mouse" || currentMotion() !== "on") return;
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => node.style.setProperty("--look", String((event.clientX / window.innerWidth - 0.5).toFixed(3))));
    };
    node.addEventListener("pointermove", drift);
    return () => {
      cancelAnimationFrame(frame);
      node.removeEventListener("pointermove", drift);
    };
  }, [scene]);

  const throwSnowball = (event: PointerEvent<HTMLElement>) => {
    if (currentMotion() !== "on" || (event.target as Element).closest("a, button, h1, p")) return;
    const box = event.currentTarget.getBoundingClientRect();
    const splat = { id: event.timeStamp, x: event.clientX - box.left, y: event.clientY - box.top };
    setSplats((all) => [...all.slice(-5), splat]);
  };

  const { data, error, reload } = useLoad(async () => {
    const [feed, entries, ngos] = await Promise.all([backend.getWishFeed(), backend.listPublicEntries(), backend.listApprovedNgos()]);
    return { feed, entries, ngos };
  });

  const closest = data
    ? [...data.feed].sort((a, b) => b.amountRaisedPaise / b.amountAskedPaise - a.amountRaisedPaise / a.amountAskedPaise).slice(0, 3)
    : [];
  const arrived = data?.entries.filter(isDelivered) ?? [];
  const told = arrived.find((e) => e.proofKey && e.kind === "Wish") ?? arrived.find((e) => e.proofKey);
  const funded = data?.entries.filter((e) => FUNDED_OR_LATER.has(e.status)).length ?? 0;
  const given = data?.entries.reduce((sum, e) => sum + e.amountRaisedPaise, 0) ?? 0;

  return (
    <>
      <section className="night full" ref={scene} onPointerDown={throwSnowball}>
        <div className="moon" aria-hidden="true"><i /><i /><i /></div>
        <div className="flight" aria-hidden="true"><div className="flight-arc"><SleighTeam silhouette /></div></div>
        <Lane key={data ? "lit" : "dark"} delivered={arrived.length} />
        <Snow />
        {splats.map((splat) => (
          <svg
            key={splat.id} className="splat" style={{ left: splat.x, top: splat.y }} viewBox="-50 -50 100 100" aria-hidden="true"
            onAnimationEnd={() => setSplats((all) => all.filter((other) => other.id !== splat.id))}
          >
            <path d="M-4 -30C10 -38 24 -26 26 -14C40 -10 38 10 26 14C24 30 8 34 -4 26C-20 36 -34 22 -28 8C-42 0 -34 -18 -22 -18C-20 -28 -12 -32 -4 -30Z" fill="var(--snow)" />
            <circle cx="38" cy="-26" r="5" fill="var(--snow)" /><circle cx="-38" cy="24" r="6" fill="var(--snow)" /><circle cx="20" cy="40" r="4" fill="var(--snow)" />
          </svg>
        ))}
        <div className="night-words">
          <p className="kicker">This winter, across India</p>
          <DropHeadline text="Be a Santa for someone this winter" />
          <p>Pick one priced need. Give any amount. See the photo when it arrives.</p>
          <div className="row">
            <Link className="button" to="/wishes">Fulfil a wish</Link>
            <Link className="button pub-button-light" to="/santa-fund">Give to the Santa Fund</Link>
          </div>
        </div>
        <div className="night-santa"><Santa pose="waving" /></div>
      </section>

      {error && <Trouble message={error} onRetry={reload} />}
      {!data && !error && <Loading />}

      {data && (
        <dl className="tally">
          <div><dt>{arrived.length === 1 ? "lit window, for a need that arrived" : "lit windows, one for each need that arrived"}</dt><dd>{arrived.length}</dd></div>
          <div><dt>{funded === 1 ? "need fully funded" : "needs fully funded"}</dt><dd>{funded}</dd></div>
          <div><dt>given so far, to {data.ngos.length} {data.ngos.length === 1 ? "NGO" : "NGOs"}</dt><dd><CountUp paise={given} /></dd></div>
        </dl>
      )}

      {closest.length > 0 && (
        <section className="pub-section" aria-labelledby="closest">
          <div className="pub-section-head">
            <Stitched id="closest">Nearly finished</Stitched>
            <Link to="/wishes">See all wishes</Link>
          </div>
          <div className="pub-grid">
            {closest.map((row) => <WishCard key={row.entryId} wish={rowToWish(row)} />)}
          </div>
        </section>
      )}

      {told && (
        <section className="told" aria-labelledby="told">
          <div className="told-words">
            <p className="kicker">One gift, start to finish</p>
            <Stitched id="told">{`${needName(told)} arrived`}</Stitched>
            <p>Once it was fully funded, {told.ngoName} in {told.ngoCity} bought it and sent this photo.</p>
            <GiftPath entry={told} />
          </div>
          <ProofPhoto entry={told} />
        </section>
      )}

      <section className="fair" aria-labelledby="fair">
        <div>
          <Stitched id="fair">Who gets help first?</Stitched>
          <p>Every NGO need is scored out of 100. The Santa Fund starts at the top and pays for each need it can fully cover.</p>
          <Link className="button button-quiet" to="/leaderboard">See the leaderboard</Link>
        </div>
        <ul className="fair-parts">
          <li className="part-neglect"><b>{DEMAND_WEIGHTS.neglect}</b><span><strong>Neglect</strong>How little of the NGO's list is done</span></li>
          <li className="part-affordability"><b>{DEMAND_WEIGHTS.affordability}</b><span><strong>Affordability</strong>How little it takes to finish</span></li>
          <li className="part-waiting"><b>{DEMAND_WEIGHTS.waiting}</b><span><strong>Waiting</strong>How long it has been open</span></li>
        </ul>
      </section>

      <section className="pub-section" aria-labelledby="trust">
        <Stitched id="trust">Why you can trust it</Stitched>
        <ul className="trust">
          <li><strong>The price is up front</strong><span>Each need shows its price, a product link and the MRP. Our team checks every NGO before it can post.</span></li>
          <li><strong>Money moves only when it's full</strong><span>The NGO is paid once a need is fully funded, and orders within 3 days.</span></li>
          <li><strong>A photo proves it</strong><span>It's due within 15 days. Amazon Rekognition checks it, and a person reviews any that don't match.</span></li>
          <li><strong>We keep nothing</strong><span>The fee is 0%. All of your gift goes to the need.</span></li>
        </ul>
      </section>
    </>
  );
}
