import { useState, type FormEvent } from "react";
import { Link, Navigate, useNavigate, useSearchParams } from "react-router-dom";
import { Field, FilePicker, Loading, Notice, PageHeader } from "../../components/ui";
import { useAction, useLoad } from "../../components/useLoad";
import { backend } from "../../lib/backend";
import { formatRupees, parseRupees } from "../../lib/money";
import { amountProblem, countOpenDemands, isWebLink, MAX_DEMAND_PAISE, MAX_OPEN_DEMANDS, MAX_WISH_PAISE, postingBlock } from "../../lib/rules";
import { ITEM_KEYWORDS, type EntryKind, type ItemKeyword } from "../../types/models";
import { AGE_GROUPS } from "./labels";

async function loadPosting() {
  const [ngo, entries] = await Promise.all([backend.getMyNgo(), backend.listMyEntries()]);
  return { ngo, entries };
}

export function PostEntry() {
  const [params, setParams] = useSearchParams();
  const kind: EntryKind = params.get("kind") === "Wish" ? "Wish" : "Demand";
  const { data, error } = useLoad(loadPosting);
  if (!data) return error ? <Notice tone="bad">{error}</Notice> : <Loading />;
  if (!data.ngo) return <Navigate to="/ngo/register" replace />;

  const block = postingBlock(data.ngo, data.entries, kind);
  const isWish = kind === "Wish";
  return (
    <div className="narrow">
      <PageHeader title={isWish ? "Post a wish" : "Post a demand"}>
        {isWish
          ? `One thing one person needs or dreams of, up to ${formatRupees(MAX_WISH_PAISE)}.`
          : `One item your whole organization needs, up to ${formatRupees(MAX_DEMAND_PAISE)}.`}
      </PageHeader>
      <div className="choices">
        {(["Demand", "Wish"] as const).map((option) => (
          <label key={option} className="choice">
            <input type="radio" name="kind" checked={kind === option} onChange={() => setParams({ kind: option }, { replace: true })} />
            <strong>{option}</strong>
            <span>{option === "Demand" ? `For everyone. ${countOpenDemands(data.entries)} of ${MAX_OPEN_DEMANDS} demands open` : "For one person. No limit"}</span>
          </label>
        ))}
      </div>
      {block ? <Notice tone="warn">{block} <Link to="/ngo">Back to your dashboard</Link></Notice> : <EntryForm key={kind} kind={kind} />}
    </div>
  );
}

function EntryForm({ kind }: { kind: EntryKind }) {
  const navigate = useNavigate();
  const isWish = kind === "Wish";
  const [form, setForm] = useState({
    item: "", itemKeyword: "Blanket" as ItemKeyword, quantity: "1", unitPrice: "", mrp: "", priceLink: "",
    firstName: "", ageGroup: AGE_GROUPS[2], story: "",
  });
  const [media, setMedia] = useState<File[]>([]);
  const [consent, setConsent] = useState(false);
  const [checked, setChecked] = useState(false);
  const { busy, error, run } = useAction();

  const set = (key: keyof typeof form) => (event: { target: { value: string } }) =>
    setForm((f) => ({ ...f, [key]: event.target.value }));

  const quantity = /^\d{1,5}$/.test(form.quantity) ? Number(form.quantity) : 0;
  const unitPricePaise = parseRupees(form.unitPrice);
  const mrpPaise = parseRupees(form.mrp);
  const total = quantity * (unitPricePaise ?? 0);
  const overCap = amountProblem(kind, total);

  const problems = {
    quantity: quantity >= 1 ? null : "Enter a whole number, 1 or more.",
    unitPrice: unitPricePaise ? null : "Enter the price in rupees, such as 450.",
    mrp: !mrpPaise
      ? "Enter the printed MRP in rupees."
      : unitPricePaise && unitPricePaise > mrpPaise
        ? "The price for one can't be more than the MRP."
        : null,
    priceLink: isWebLink(form.priceLink.trim()) ? null : "Paste the full link to the product, starting with https://",
  };
  const show = (key: keyof typeof problems) => (checked ? problems[key] : null);

  function submit(event: FormEvent) {
    event.preventDefault();
    setChecked(true);
    if (Object.values(problems).some(Boolean) || overCap || !unitPricePaise || !mrpPaise) return;
    void run(async () => {
      const mediaKey = isWish && media.length ? await backend.upload(media[0], "wish-media") : undefined;
      const entry = await backend.createEntry({
        kind,
        item: form.item.trim(),
        itemKeyword: form.itemKeyword,
        quantity,
        unitPricePaise,
        mrpPaise,
        priceLink: form.priceLink.trim(),
        ...(isWish && {
          beneficiaryFirstName: form.firstName.trim(), ageGroup: form.ageGroup, story: form.story.trim(), mediaKey,
        }),
      });
      navigate("/ngo", { state: { posted: entry.item } });
    });
  }

  return (
    <form className="form" onSubmit={submit}>
      {isWish && (
        <fieldset className="form-section">
          <legend>Who is it for?</legend>
          <div className="form-grid">
            <Field label="First name" hint="First name only.">
              {(p) => (
                <input
                  {...p} required maxLength={30} pattern="\S+" title="First name only, with no spaces"
                  value={form.firstName} onChange={set("firstName")}
                />
              )}
            </Field>
            <Field label="Age group">
              {(p) => <select {...p} value={form.ageGroup} onChange={set("ageGroup")}>{AGE_GROUPS.map((a) => <option key={a}>{a}</option>)}</select>}
            </Field>
          </div>
          <Field label="Their story" hint="Why this matters to them. Leave out surnames, schools and addresses.">
            {(p) => <textarea {...p} required maxLength={500} value={form.story} onChange={set("story")} />}
          </Field>
          <FilePicker label="Photo or video (optional)" rule="media" files={media} onChange={setMedia} />
          <label className="check">
            <input type="checkbox" required checked={consent} onChange={(e) => setConsent(e.target.checked)} />
            <span>We have consent, from a guardian if they are under 18, to share this publicly.</span>
          </label>
        </fieldset>
      )}

      <fieldset className="form-section">
        <legend>What is needed?</legend>
        <div className="form-grid">
          <Field label="Item">
            {(p) => <input {...p} required maxLength={80} placeholder={isWish ? "Science kit" : "Woollen blankets"} value={form.item} onChange={set("item")} />}
          </Field>
          <Field label="Category" hint="We look for this in your delivery photo.">
            {(p) => <select {...p} value={form.itemKeyword} onChange={set("itemKeyword")}>{ITEM_KEYWORDS.map((t) => <option key={t}>{t}</option>)}</select>}
          </Field>
        </div>
        <div className="form-grid">
          <Field label="Quantity" error={show("quantity")}>
            {(p) => <input {...p} inputMode="numeric" value={form.quantity} onChange={set("quantity")} />}
          </Field>
          <Field label="Price for one (₹)" error={show("unitPrice")}>
            {(p) => <input {...p} inputMode="decimal" value={form.unitPrice} onChange={set("unitPrice")} />}
          </Field>
        </div>
        {total > 0 && (overCap ? <Notice tone="bad">{overCap}</Notice> : <Notice>You are asking for <b>{formatRupees(total)}</b> in total.</Notice>)}
      </fieldset>

      <fieldset className="form-section">
        <legend>Show where the price comes from</legend>
        <Field label="Product link" error={show("priceLink")}>
          {(p) => <input {...p} inputMode="url" value={form.priceLink} onChange={set("priceLink")} />}
        </Field>
        <Field label="MRP for one (₹)" error={show("mrp")}>
          {(p) => <input {...p} inputMode="decimal" value={form.mrp} onChange={set("mrp")} />}
        </Field>
      </fieldset>

      {error && <Notice tone="bad">{error}</Notice>}
      <div className="row">
        <button className="button" disabled={busy}>{busy ? "Posting…" : `Post ${kind.toLowerCase()}`}</button>
        <Link to="/ngo">Cancel</Link>
      </div>
    </form>
  );
}
