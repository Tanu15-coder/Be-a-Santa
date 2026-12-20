import { useState, type FormEvent } from "react";
import { Field, FilePicker, Notice, StoredFile } from "../../components/ui";
import { useAction } from "../../components/useLoad";
import { backend, type NgoInput } from "../../lib/backend";
import type { Ngo, NgoType } from "../../types/models";
import { NGO_TYPES } from "./labels";

const GROUPS = [
  { key: "childrenCount", label: "Children" },
  { key: "elderlyCount", label: "Older people" },
  { key: "otherCount", label: "Others" },
] as const;

/** Used for both registration and editing the profile. */
export function NgoForm({ ngo, submitLabel, onSave }: { ngo?: Ngo; submitLabel: string; onSave(input: NgoInput): Promise<void> }) {
  const [form, setForm] = useState({
    name: ngo?.name ?? "",
    type: ngo?.type ?? ("Orphanage" as NgoType),
    city: ngo?.city ?? "",
    address: ngo?.address ?? "",
    regNumber: ngo?.regNumber ?? "",
    darpanId: ngo?.darpanId ?? "",
    pan: ngo?.pan ?? "",
    contactPhone: ngo?.contactPhone ?? "",
    about: ngo?.about ?? "",
    has80G: ngo?.has80G ?? false,
  });
  const [counts, setCounts] = useState({
    childrenCount: String(ngo?.childrenCount ?? ""),
    elderlyCount: String(ngo?.elderlyCount ?? ""),
    otherCount: String(ngo?.otherCount ?? ""),
  });
  const [docKeys, setDocKeys] = useState(ngo?.docKeys ?? []);
  const [introKeys, setIntroKeys] = useState(ngo?.introMediaKeys ?? []);
  const [docs, setDocs] = useState<File[]>([]);
  const [intro, setIntro] = useState<File[]>([]);
  const [problems, setProblems] = useState<{ counts?: string; docs?: string }>({});
  const { busy, error, run } = useAction();

  const set = (key: "name" | "type" | "city" | "address" | "regNumber" | "darpanId" | "pan" | "contactPhone" | "about") => (event: { target: { value: string } }) =>
    setForm((f) => ({ ...f, [key]: event.target.value }));

  function submit(event: FormEvent) {
    event.preventDefault();
    const people = {
      childrenCount: Number(counts.childrenCount || 0),
      elderlyCount: Number(counts.elderlyCount || 0),
      otherCount: Number(counts.otherCount || 0),
    };
    const found = {
      counts: Object.values(people).some((n) => n > 0) ? undefined : "Enter how many people you care for in at least one group.",
      docs: docKeys.length + docs.length > 0 ? undefined : "Add at least one registration document.",
    };
    setProblems(found);
    if (found.counts || found.docs) return;

    void run(async () => {
      // Keep what has uploaded, so a retry after a failure doesn't upload it again.
      const allDocs = [...docKeys];
      for (const file of docs) {
        allDocs.push(await backend.upload(file, "ngo-docs"));
        setDocKeys([...allDocs]);
        setDocs((left) => left.filter((f) => f !== file));
      }
      const allIntro = [...introKeys];
      for (const file of intro) {
        allIntro.push(await backend.upload(file, "wish-media"));
        setIntroKeys([...allIntro]);
        setIntro((left) => left.filter((f) => f !== file));
      }
      await onSave({
        ...form,
        name: form.name.trim(),
        city: form.city.trim(),
        address: form.address.trim(),
        regNumber: form.regNumber.trim(),
        darpanId: form.darpanId.trim().toUpperCase() || undefined,
        pan: form.pan.trim().toUpperCase() || undefined,
        contactPhone: form.contactPhone.trim(),
        about: form.about.trim(),
        ...people,
        docKeys: allDocs,
        introMediaKeys: allIntro,
      });
    });
  }

  return (
    <form className="form" onSubmit={submit}>
      <fieldset className="form-section">
        <legend>About your organization</legend>
        <Field label="Registered name">{(p) => <input {...p} required maxLength={120} value={form.name} onChange={set("name")} />}</Field>
        <div className="form-grid">
          <Field label="Type">
            {(p) => (
              <select {...p} value={form.type} onChange={set("type")}>
                {Object.entries(NGO_TYPES).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
              </select>
            )}
          </Field>
          <Field label="City">
            {(p) => <input {...p} required list="cities" maxLength={60} value={form.city} onChange={set("city")} />}
          </Field>
          <datalist id="cities"><option value="Jaipur" /><option value="Karauli" /></datalist>
        </div>
        <Field label="Address" hint="Every gift is delivered here.">
          {(p) => <input {...p} required maxLength={250} value={form.address} onChange={set("address")} />}
        </Field>
        <div className="form-grid">
          <Field label="Registration number">
            {(p) => <input {...p} required maxLength={60} value={form.regNumber} onChange={set("regNumber")} />}
          </Field>
          <Field label="Phone">
            {(p) => (
              <input
                {...p} type="tel" autoComplete="tel" required pattern="[+]?[0-9 \-]{10,15}" title="10 digits, with or without +91"
                value={form.contactPhone} onChange={set("contactPhone")}
              />
            )}
          </Field>
        </div>
        <div className="form-grid">
          <Field label="NGO Darpan ID" hint="From ngodarpan.gov.in, like RJ/2017/0123456.">
            {(p) => (
              <input
                {...p} required maxLength={20} pattern="[A-Za-z]{2}/[0-9]{4}/[0-9]{6,7}" title="Like RJ/2017/0123456"
                value={form.darpanId} onChange={set("darpanId")}
              />
            )}
          </Field>
          <Field label="PAN of the organization">
            {(p) => (
              <input
                {...p} required maxLength={10} pattern="[A-Za-z]{5}[0-9]{4}[A-Za-z]" title="10 characters, like AAATG1234K"
                value={form.pan} onChange={set("pan")}
              />
            )}
          </Field>
        </div>
        <p className="soft">We read your documents automatically to check these numbers, then a person reviews them.</p>
        <Field label="What you do" hint="One or two sentences for donors.">
          {(p) => <textarea {...p} required maxLength={400} value={form.about} onChange={set("about")} />}
        </Field>
      </fieldset>

      <fieldset className="form-section">
        <legend>People in your care</legend>
        <div className="form-grid">
          {GROUPS.map(({ key, label }) => (
            <Field key={key} label={label}>
              {(p) => (
                <input
                  {...p} type="number" min={0} max={100000} step={1} placeholder="0" value={counts[key]}
                  onChange={(e) => setCounts((c) => ({ ...c, [key]: e.target.value }))}
                />
              )}
            </Field>
          ))}
        </div>
        {problems.counts && <p className="field-error" role="alert">{problems.counts}</p>}
      </fieldset>

      <fieldset className="form-section">
        <legend>Documents and photos</legend>
        <p className="soft">Only you and our admins can see your documents. Intro photos and videos are public.</p>
        <SavedFiles keys={docKeys} label="Document" onRemove={(key) => setDocKeys((k) => k.filter((x) => x !== key))} />
        <FilePicker label="Registration documents" rule="document" multiple files={docs} onChange={setDocs} error={problems.docs} />
        <label className="check">
          <input type="checkbox" checked={form.has80G} onChange={(e) => setForm((f) => ({ ...f, has80G: e.target.checked }))} />
          <span>We have 80G status. Include the certificate in your documents.</span>
        </label>
        <SavedFiles keys={introKeys} label="Intro" onRemove={(key) => setIntroKeys((k) => k.filter((x) => x !== key))} />
        <FilePicker label="Intro photos or video (optional)" rule="media" multiple files={intro} onChange={setIntro} />
      </fieldset>

      {error && <Notice tone="bad">{error}</Notice>}
      <div><button className="button" disabled={busy}>{busy ? "Saving…" : submitLabel}</button></div>
    </form>
  );
}

function SavedFiles({ keys, label, onRemove }: { keys: string[]; label: string; onRemove(key: string): void }) {
  return keys.map((key, index) => (
    <div key={key} className="row">
      <StoredFile fileKey={key} label={`${label} ${index + 1}`} />
      <button type="button" className="link" onClick={() => onRemove(key)}>
        Remove<span className="sr-only"> {label.toLowerCase()} {index + 1}</span>
      </button>
    </div>
  ));
}
