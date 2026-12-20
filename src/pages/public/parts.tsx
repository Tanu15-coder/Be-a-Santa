import { useEffect, useRef, useState, type CSSProperties } from "react";
import { Link, useLocation } from "react-router-dom";
import { useAuth } from "../../auth/context";
import { Field, Loading, Notice, Ribbon } from "../../components/ui";
import { useAction } from "../../components/useLoad";
import { Flurry, Postmark } from "../../components/winter/Decor";
import { useSeen } from "../../components/winter/effects";
import { ItemArt } from "../../components/winter/ItemArt";
import { Santa, SantaPop } from "../../components/winter/Santa";
import { MiniSleigh } from "../../components/winter/Sleigh";
import { backend, type DonateResult } from "../../lib/backend";
import { formatDay } from "../../lib/dates";
import { donationProblem, MIN_DONATION_PAISE } from "../../lib/funding";
import { formatRupees, parseRupees } from "../../lib/money";
import { isOpen, remainingPaise } from "../../lib/scores";
import type { Entry, ItemKeyword } from "../../types/models";
import { DemoPayment } from "./DemoPayment";
import { hasStory, isDelivered, ITEM_TONE, type WishLike } from "./helpers";
import { VideoStory } from "./VideoStory";

const isVideo = (key: string) => /\.mp4$/i.test(key);
/** A photo picked in the posting form, shown in its preview before it is uploaded. */
const isPicked = (key: string) => key.startsWith("blob:");

/** optional leaves the space empty when the file is missing, instead of drawing the item. */
export function EntryPhoto({ mediaKey, itemKeyword, alt, big = false, optional = false }: { mediaKey?: string; itemKeyword: ItemKeyword; alt: string; big?: boolean; optional?: boolean }) {
  const [loaded, setLoaded] = useState<{ key: string; url: string | null }>();
  useEffect(() => {
    let current = true;
    if (mediaKey && !isPicked(mediaKey)) backend.fileUrl(mediaKey).then((url) => current && setLoaded({ key: mediaKey, url }), () => undefined);
    return () => {
      current = false;
    };
  }, [mediaKey]);
  const url = mediaKey && isPicked(mediaKey) ? mediaKey : mediaKey && loaded?.key === mediaKey ? loaded.url : null;

  const className = `pub-photo${big ? " pub-photo-big" : ""}`;
  if (url && mediaKey && isVideo(mediaKey)) return <video className={className} src={url} controls aria-label={alt} />;
  if (url) return <img className={className} src={url} alt={alt} />;
  if (optional) return null;
  return (
    <div className={`${className} pub-photo-empty ${ITEM_TONE[itemKeyword]}`} role="img" aria-label={alt}>
      <ItemArt keyword={itemKeyword} />
      {mediaKey && isVideo(mediaKey) && <small>Video story</small>}
    </div>
  );
}

/** The price screenshot or the shop's bill, opened in a new tab. */
export function PriceProof({ entry }: { entry: Entry }) {
  const key = entry.priceProofKey;
  const [loaded, setLoaded] = useState<{ key: string; url: string | null }>();
  useEffect(() => {
    let current = true;
    if (key) backend.fileUrl(key).then((url) => current && setLoaded({ key, url }), () => undefined);
    return () => {
      current = false;
    };
  }, [key]);
  const url = loaded?.key === key ? loaded?.url : null;
  if (!url) return null;
  return <a href={url} target="_blank" rel="noreferrer noopener">{entry.priceLink ? "See the price screenshot" : "See the bill"}<span className="sr-only"> (opens a new tab)</span></a>;
}

export function WishCard({ wish }: { wish: WishLike }) {
  const left = remainingPaise({ amountAskedPaise: wish.amountAskedPaise, amountRaisedPaise: wish.amountRaisedPaise });
  const name = wish.beneficiaryFirstName ?? "A child";
  const [watching, setWatching] = useState(false);
  return (
    <article className={`need-card ${ITEM_TONE[wish.itemKeyword]}`}>
      <div className="need-card-art">
        {wish.mediaKey && !isVideo(wish.mediaKey) ? <EntryPhoto mediaKey={wish.mediaKey} itemKeyword={wish.itemKeyword} alt={wish.item} /> : <ItemArt keyword={wish.itemKeyword} />}
        {hasStory(wish) && <button type="button" className="story-badge" onClick={() => setWatching(true)}>Story<span className="sr-only">: watch {name}'s video</span></button>}
      </div>
      <div className="need-card-words">
        <p className="need-card-who">{name}{wish.ageGroup && `, ${wish.ageGroup}`}</p>
        <h3>{wish.item}</h3>
        <p>{wish.ngoName}, {wish.ngoCity}</p>
      </div>
      <div className="need-card-foot">
        <Ribbon raisedPaise={wish.amountRaisedPaise} askedPaise={wish.amountAskedPaise} />
        <div className="need-card-give">
          <span className="need-card-left">{left > 0 ? <><b>{formatRupees(left)}</b> to go</> : "Fully funded"}</span>
          <Link className="button button-small" to={`/wishes/${wish.id}`}>
            {left > 0 ? "Give" : "See it"}<span className="sr-only"> to {name}'s wish</span>
          </Link>
        </div>
      </div>
      {watching && <VideoStory name={name} item={wish.item} demo={wish.id.startsWith("seed-")} videoKey={wish.videoKey} onClose={() => setWatching(false)} />}
    </article>
  );
}

export function GiftPath({ entry, givenOn }: { entry: Entry; givenOn?: string }) {
  const ref = useSeen<HTMLDivElement>();
  const delivered = isDelivered(entry);
  const steps: { label: string; when?: string; due?: string; done: boolean }[] = [
    { label: givenOn ? "You gave" : "Posted", when: formatDay(givenOn ?? entry.createdAt), done: true },
    { label: "Fully funded", when: entry.fundedAt && formatDay(entry.fundedAt), done: Boolean(entry.fundedAt) },
    {
      label: "Ordered",
      when: entry.orderedAt && formatDay(entry.orderedAt),
      due: entry.orderedAt ? undefined : entry.orderBy && formatDay(entry.orderBy),
      done: Boolean(entry.orderedAt) || delivered,
    },
    {
      label: entry.status === "Flagged" ? "Photo being checked" : "Arrived",
      when: entry.deliveredAt && formatDay(entry.deliveredAt),
      due: entry.deliveredAt ? undefined : entry.proofDue && formatDay(entry.proofDue),
      done: delivered,
    },
  ];
  const stage = steps.map((step) => step.done).lastIndexOf(true);
  return (
    <div className="path" ref={ref} data-seen="false" style={{ "--stage": stage } as CSSProperties}>
      <div className="path-road" aria-hidden="true">
        <svg className="path-line" viewBox="0 0 400 20" preserveAspectRatio="none"><path d="M50 12H350" stroke="var(--edge)" strokeWidth="4" strokeDasharray="3 8" strokeLinecap="round" /></svg>
        <div className="path-run"><MiniSleigh /></div>
      </div>
      <ol>
        {steps.map((step, i) => (
          <li key={step.label} data-done={step.done} aria-current={i === stage ? "step" : undefined}>
            <strong>{step.label}</strong>
            {step.when && <span className="nowrap">{step.when}</span>}
            {step.due && <span>by <span className="nowrap">{step.due}</span></span>}
          </li>
        ))}
      </ol>
    </div>
  );
}

export function ProofPhoto({ entry }: { entry: Entry }) {
  if (!isDelivered(entry) || !entry.proofKey) return null;
  return (
    <figure className="proof">
      <div className="proof-photo">
        <EntryPhoto mediaKey={entry.proofKey} itemKeyword={entry.itemKeyword} alt={`Delivery photo: ${entry.item}`} />
        <Postmark stamped day={entry.deliveredAt && formatDay(entry.deliveredAt)} />
      </div>
      <figcaption>{entry.proofCheck === "Match" ? "Checked by Amazon Rekognition" : "Checked by our team"}</figcaption>
    </figure>
  );
}

const QUICK_PAISE = [200_00, 500_00, 1_000_00];

type GiveTarget = { kind: "SantaFund" } | { kind: "Entry"; entry: Entry };

function Thanks({ entry, result, onAgain }: { entry: Entry | null; result: DonateResult; onAgain(): void }) {
  const name = entry?.kind === "Wish" ? entry.beneficiaryFirstName : undefined;
  const complete = result.status === "Funded";
  return (
    <section className={`pub-give pub-give-done ${complete ? "pub-give-complete" : ""}`} aria-live="polite">
      {complete ? <SantaPop /> : <Santa pose="waving" className="thanks-santa" />}
      {complete && <p className="kicker">Ho ho ho! It's complete</p>}
      <h2>{name ? `You're ${name}'s Santa!` : "You're a Santa!"}</h2>
      {entry && result.amountRaisedPaise !== undefined && <Ribbon raisedPaise={result.amountRaisedPaise} askedPaise={entry.amountAskedPaise} />}
      {complete && entry && (
        <p>
          The money goes to {entry.ngoName} today.{" "}
          {entry.orderBy && entry.proofDue ? (
            <>They order by <b className="nowrap">{formatDay(entry.orderBy)}</b> and show a delivery photo by <b className="nowrap">{formatDay(entry.proofDue)}</b>.</>
          ) : (
            "They order within 3 days."
          )}
        </p>
      )}
      {!entry && (
        <p>
          Your gift is in the Santa Fund
          {result.fundBalancePaise !== undefined && <>, which now holds <b>{formatRupees(result.fundBalancePaise)}</b></>}. It pays out
          tonight from the top of the leaderboard.
        </p>
      )}
      {entry && !complete && <p>When the strip is finished, the NGO gets the money and buys it. You'll see the photo when it arrives.</p>}
      <div className="row">
        <Link className="button" to="/me">See my gifts</Link>
        {(!entry || !complete) && <button type="button" className="button button-quiet" onClick={onAgain}>Give again</button>}
      </div>
      {complete && <Flurry />}
    </section>
  );
}

export function GivePanel({ target, onGiven }: { target: GiveTarget; onGiven?(result: DonateResult): void }) {
  const { user } = useAuth();
  const location = useLocation();
  const entry = target.kind === "Entry" ? target.entry : null;
  const left = entry ? remainingPaise(entry) : null;
  const [amount, setAmount] = useState<number | null>(null);
  const [typed, setTyped] = useState("");
  const [result, setResult] = useState<DonateResult | null>(null);
  const [paying, setPaying] = useState(false);
  const paid = useRef<DonateResult | null>(null);
  const { busy, error, run } = useAction();

  if (result) {
    return (
      <Thanks
        key={result.donationId}
        entry={entry}
        result={result}
        onAgain={() => {
          setResult(null);
          setAmount(null);
          setTyped("");
        }}
      />
    );
  }

  if (entry && (!isOpen(entry) || !left)) {
    return (
      <section className="pub-give pub-give-done">
        <Santa pose="waving" className="thanks-santa" />
        <h2>{isDelivered(entry) ? "It has arrived" : "Fully funded"}</h2>
        <p>{isDelivered(entry) ? "Thank you, Santas! The delivery photo is on this page." : "Every rupee is in. This page shows when it is ordered and when it arrives."}</p>
        <div><Link className="button" to="/wishes">Find another wish</Link></div>
      </section>
    );
  }

  const problem = amount === null ? null : donationProblem(entry, amount);
  const quick = QUICK_PAISE.filter((p) => left === null || p < left);
  const choose = (paise: number) => {
    setAmount(paise);
    setTyped("");
  };

  return (
    <section className="pub-give" aria-labelledby="give-title">
      <h2 id="give-title">{entry ? "Give to this" : "Give to the Santa Fund"}</h2>
      {user === undefined && <Loading />}
      {user === null && (
        <>
          <p>Log in as a donor to give. It takes a minute to sign up.</p>
          <div className="row">
            <Link className="button" to="/login" state={{ from: location.pathname }}>Log in to give</Link>
            <Link className="button button-quiet" to="/signup">Sign up</Link>
          </div>
        </>
      )}
      {user && user.role !== "Donor" && <Notice tone="warn">Giving needs a donor account. You are logged in as {user.role === "NGO" ? "an NGO" : "an admin"}.</Notice>}
      {user?.role === "Donor" && (
        <form
          className="pub-give-form"
          onSubmit={(event) => {
            event.preventDefault();
            if (amount === null || problem) return;
            setPaying(true);
          }}
        >
          <div className="pub-amounts" role="group" aria-label="Amount">
            {quick.map((p) => (
              <button key={p} type="button" className="pub-amount" aria-pressed={amount === p && !typed} onClick={() => choose(p)}>
                {formatRupees(p)}
              </button>
            ))}
            {left !== null && (
              <button type="button" className="pub-amount pub-amount-all" aria-pressed={amount === left && !typed} onClick={() => choose(left)}>
                Complete it, {formatRupees(left)}
              </button>
            )}
          </div>
          <Field label="Or type an amount in rupees" error={typed && problem ? problem : typed && amount === null ? "Type an amount like 750." : null}>
            {(props) => (
              <input
                {...props}
                inputMode="decimal"
                value={typed}
                placeholder="₹"
                onChange={(event) => {
                  setTyped(event.target.value);
                  setAmount(event.target.value.trim() ? parseRupees(event.target.value) : null);
                }}
              />
            )}
          </Field>
          {!typed && problem && <p className="field-error">{problem}</p>}
          {error && <Notice tone="bad">{error}</Notice>}
          <button className="button pub-give-go" disabled={busy || amount === null || Boolean(problem)}>
            {busy ? "Giving…" : amount !== null && !problem ? `Give ${formatRupees(amount)}` : "Give"}
          </button>
          <p className="pub-small soft">
            Test payment. No real money moves. 0% fee: all of it goes to the need.
            {left === null && ` At least ${formatRupees(MIN_DONATION_PAISE)}.`}
          </p>
        </form>
      )}
      {paying && amount !== null && (
        <DemoPayment
          amountPaise={amount}
          pay={async () => {
            paid.current = null;
            await run(async () => {
              paid.current = await backend.donate({ target: target.kind, entryId: entry?.id, amountPaise: amount });
            });
            return paid.current !== null;
          }}
          onDone={() => {
            setPaying(false);
            if (!paid.current) return;
            setResult(paid.current);
            onGiven?.(paid.current);
          }}
          onClose={() => setPaying(false)}
        />
      )}
    </section>
  );
}
