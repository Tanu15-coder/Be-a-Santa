import { useEffect, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { useAuth } from "../../auth/context";
import { Field, Loading, Notice, Ribbon, StatusPill } from "../../components/ui";
import { useAction } from "../../components/useLoad";
import { backend, type DonateResult } from "../../lib/backend";
import { formatDay } from "../../lib/dates";
import { donationProblem, MIN_DONATION_PAISE } from "../../lib/funding";
import { formatRupees, parseRupees } from "../../lib/money";
import { isOpen, remainingPaise } from "../../lib/scores";
import { ITEM_ART, type WishLike } from "./helpers";
import type { Entry, ItemKeyword } from "../../types/models";

// Components shared by the public pages and My gifts.

const isVideo = (key: string) => /\.mp4$/i.test(key);

/** A wish photo or video, or a friendly placeholder by item type when there is none. */
export function EntryPhoto({ mediaKey, itemKeyword, alt, big = false }: { mediaKey?: string; itemKeyword: ItemKeyword; alt: string; big?: boolean }) {
  const [loaded, setLoaded] = useState<{ key: string; url: string | null }>();
  useEffect(() => {
    let current = true;
    if (mediaKey) backend.fileUrl(mediaKey).then((url) => current && setLoaded({ key: mediaKey, url }), () => undefined);
    return () => {
      current = false;
    };
  }, [mediaKey]);
  const url = mediaKey && loaded?.key === mediaKey ? loaded.url : null;

  const className = `pub-photo${big ? " pub-photo-big" : ""}`;
  if (url && mediaKey && isVideo(mediaKey)) return <video className={className} src={url} controls aria-label={alt} />;
  if (url) return <img className={className} src={url} alt={alt} />;
  return (
    <div className={`${className} pub-photo-empty pub-tone-${ITEM_ART[itemKeyword].tone}`} role="img" aria-label={alt}>
      <img src={ITEM_ART[itemKeyword].src} alt="" />
      {mediaKey && isVideo(mediaKey) && <small>Video story</small>}
    </div>
  );
}

export function WishCard({ wish }: { wish: WishLike }) {
  const left = remainingPaise({ amountAskedPaise: wish.amountAskedPaise, amountRaisedPaise: wish.amountRaisedPaise });
  const name = wish.beneficiaryFirstName ?? "A child";
  return (
    <article className="pub-card">
      <EntryPhoto mediaKey={wish.mediaKey} itemKeyword={wish.itemKeyword} alt={wish.mediaKey ? `${name}'s photo` : wish.item} />
      <div className="pub-card-body">
        <div className="tag-head">
          <h3>{name}{wish.ageGroup && <span className="pub-age">, {wish.ageGroup}</span>}</h3>
          {wish.videoKey && <span className="pub-badge">Video</span>}
        </div>
        <p className="pub-item">{wish.item}</p>
        {wish.story && <p className="pub-story">{wish.story}</p>}
        <p className="soft pub-small">{wish.ngoName}, {wish.ngoCity}</p>
        <Ribbon raisedPaise={wish.amountRaisedPaise} askedPaise={wish.amountAskedPaise} />
        <div className="pub-card-foot">
          <span>{left > 0 ? <><strong>{formatRupees(left)}</strong> to go</> : "Fully funded"}</span>
          <Link className="button button-small" to={`/wishes/${wish.id}`}>
            {left > 0 ? "Give" : "See it"}<span className="sr-only"> to {name}'s wish</span>
          </Link>
        </div>
      </div>
    </article>
  );
}

/** Fully funded → ordered → delivered, with the proof photo once it is in. */
export function Timeline({ entry, givenOn }: { entry: Entry; givenOn?: string }) {
  const steps: { label: string; when?: string; done: boolean }[] = [];
  if (givenOn) steps.push({ label: "You gave", when: formatDay(givenOn), done: true });
  steps.push({ label: "Fully funded", when: entry.fundedAt && formatDay(entry.fundedAt), done: Boolean(entry.fundedAt) });
  steps.push({
    label: "Ordered",
    when: entry.orderedAt ? formatDay(entry.orderedAt) : entry.orderBy ? `due by ${formatDay(entry.orderBy)}` : undefined,
    done: Boolean(entry.orderedAt),
  });
  const delivered = entry.status === "Delivered" || entry.status === "Closed";
  steps.push({
    label: entry.status === "Flagged" ? "Proof is being checked" : "Delivered",
    when: entry.deliveredAt ? formatDay(entry.deliveredAt) : entry.proofDue ? `proof due by ${formatDay(entry.proofDue)}` : undefined,
    done: delivered,
  });
  return (
    <div className="pub-timeline-wrap">
      <ol className="pub-timeline">
        {steps.map((s) => (
          <li key={s.label} data-done={s.done}>
            <strong>{s.label}</strong>
            {s.when && <span>{s.when}</span>}
          </li>
        ))}
      </ol>
      {delivered && entry.proofKey && (
        <figure className="pub-proof">
          <EntryPhoto mediaKey={entry.proofKey} itemKeyword={entry.itemKeyword} alt={`Delivery photo: ${entry.item}`} />
          <figcaption>
            Delivery photo{entry.proofCheck === "Match" && ", checked by Amazon Rekognition"}
          </figcaption>
        </figure>
      )}
    </div>
  );
}

const QUICK_PAISE = [200_00, 500_00, 1_000_00];

type GiveTarget = { kind: "SantaFund" } | { kind: "Entry"; entry: Entry };

/**
 * The Give panel. A test payment: the donate call does what the payment confirmation will do
 * once Razorpay is in, and no real money moves.
 */
export function GivePanel({ target, onGiven }: { target: GiveTarget; onGiven?(result: DonateResult): void }) {
  const { user } = useAuth();
  const location = useLocation();
  const entry = target.kind === "Entry" ? target.entry : null;
  const left = entry ? remainingPaise(entry) : null;
  const [amount, setAmount] = useState<number | null>(null);
  const [typed, setTyped] = useState("");
  const [result, setResult] = useState<DonateResult | null>(null);
  const { busy, error, run } = useAction();

  if (result) {
    const wishName = entry?.kind === "Wish" ? entry.beneficiaryFirstName : undefined;
    return (
      <section className="pub-give pub-give-done" aria-live="polite">
        <h2>{wishName ? `You're ${wishName}'s Santa!` : "You're a Santa!"}</h2>
        {entry && result.amountRaisedPaise !== undefined && (
          <Ribbon raisedPaise={result.amountRaisedPaise} askedPaise={entry.amountAskedPaise} />
        )}
        {result.status === "Funded" ? (
          <p>
            <strong>Fully funded!</strong> The money goes to {entry?.ngoName} today. They order within 3 days.
          </p>
        ) : target.kind === "SantaFund" ? (
          <p>Your gift is in the Santa Fund{result.fundBalancePaise !== undefined && <>, which now holds <strong>{formatRupees(result.fundBalancePaise)}</strong></>}. It pays out tonight to the top of the leaderboard.</p>
        ) : (
          <p>We'll show you the photo when it arrives.</p>
        )}
        <div className="row">
          <Link className="button" to="/me">See my gifts</Link>
          <button type="button" className="button button-quiet" onClick={() => { setResult(null); setAmount(null); setTyped(""); }}>
            Give again
          </button>
        </div>
      </section>
    );
  }

  if (entry && (!isOpen(entry) || !left)) {
    return (
      <section className="pub-give">
        <Notice tone="good" title="Fully funded">
          {entry.status === "Delivered" || entry.status === "Closed"
            ? "This has been delivered. Thank you, Santas!"
            : "Every rupee is in. Look below for when it is ordered and delivered."}
        </Notice>
      </section>
    );
  }

  const problem = amount === null ? null : donationProblem(entry, amount);
  const quick = QUICK_PAISE.filter((p) => left === null || p < left);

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
            void run(async () => {
              const next = await backend.donate({ target: target.kind, entryId: entry?.id, amountPaise: amount });
              setResult(next);
              onGiven?.(next);
            });
          }}
        >
          <div className="pub-amounts" role="group" aria-label="Amount">
            {quick.map((p) => (
              <button key={p} type="button" className="pub-amount" aria-pressed={amount === p && !typed} onClick={() => { setAmount(p); setTyped(""); }}>
                {formatRupees(p)}
              </button>
            ))}
            {left !== null && (
              <button type="button" className="pub-amount" aria-pressed={amount === left && !typed} onClick={() => { setAmount(left); setTyped(""); }}>
                Complete it ({formatRupees(left)})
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
          <p className="pub-small soft">
            Test payment. No real money moves. 0% fee: all of it goes to the need.
            {left === null && ` At least ${formatRupees(MIN_DONATION_PAISE)}.`}
          </p>
          {error && <Notice tone="bad">{error}</Notice>}
          <div>
            <button className="button" disabled={busy || amount === null || Boolean(problem)}>
              {busy ? "Giving…" : amount !== null && !problem ? `Give ${formatRupees(amount)}` : "Give"}
            </button>
          </div>
        </form>
      )}
    </section>
  );
}

export function StatusAndRibbon({ entry }: { entry: Entry }) {
  return (
    <>
      <StatusPill status={entry.status} />
      <Ribbon raisedPaise={entry.amountRaisedPaise} askedPaise={entry.amountAskedPaise} />
    </>
  );
}
