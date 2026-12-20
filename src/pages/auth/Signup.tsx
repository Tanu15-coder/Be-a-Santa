import { useState, type FormEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Field, Notice, PageHeader } from "../../components/ui";
import { useAction } from "../../components/useLoad";
import { backend, type SignUpRole } from "../../lib/backend";

const ROLES: { role: SignUpRole; title: string; text: string }[] = [
  { role: "Donor", title: "I want to give", text: "Fund a wish or a need, in any amount." },
  { role: "NGO", title: "We need support", text: "Post needs for an NGO, orphanage or home." },
];

export function Signup() {
  const navigate = useNavigate();
  const [role, setRole] = useState<SignUpRole>("Donor");
  const [form, setForm] = useState({ name: "", email: "", password: "", orgName: "", orgType: "Company" });
  const [code, setCode] = useState("");
  const [isOrg, setIsOrg] = useState(false);
  const [step, setStep] = useState<"details" | "code">("details");
  const { busy, error, run } = useAction();

  const set = (key: keyof typeof form) => (event: { target: { value: string } }) =>
    setForm((f) => ({ ...f, [key]: event.target.value }));
  const email = form.email.trim();
  const orgDonor = role === "Donor" && isOrg;

  function submitDetails(event: FormEvent) {
    event.preventDefault();
    void run(async () => {
      await backend.signUp({
        role,
        isOrg: orgDonor,
        name: form.name.trim(),
        email,
        password: form.password,
        ...(orgDonor && { orgName: form.orgName.trim(), orgType: form.orgType }),
      });
      setStep("code");
    });
  }

  function submitCode(event: FormEvent) {
    event.preventDefault();
    void run(async () => {
      await backend.confirmSignUp(email, code.trim());
      navigate("/login", { state: { confirmed: true, email } });
    });
  }

  if (step === "code") {
    return (
      <div className="narrow">
        <PageHeader title="Check your email">We sent a 6-digit code to {email}.</PageHeader>
        <form className="form" onSubmit={submitCode}>
          <Field label="Code">
            {(p) => <input {...p} inputMode="numeric" autoComplete="one-time-code" required value={code} onChange={(e) => setCode(e.target.value)} />}
          </Field>
          {error && <Notice tone="bad">{error}</Notice>}
          <div className="row">
            <button className="button" disabled={busy}>{busy ? "Confirming…" : "Confirm email"}</button>
            <button type="button" className="link" onClick={() => setStep("details")}>Change email</button>
          </div>
        </form>
      </div>
    );
  }

  return (
    <div className="narrow">
      <PageHeader title="Create an account">Already have one? <Link to="/login">Log in</Link></PageHeader>
      <form className="form" onSubmit={submitDetails}>
        <fieldset className="form-section">
          <legend>What brings you here?</legend>
          <div className="choices">
            {ROLES.map((option) => (
              <label key={option.role} className="choice">
                <input type="radio" name="role" checked={role === option.role} onChange={() => setRole(option.role)} />
                <strong>{option.title}</strong>
                <span>{option.text}</span>
              </label>
            ))}
          </div>
        </fieldset>
        <fieldset className="form-section">
          <legend>Your details</legend>
          {role === "Donor" && (
            <label className="check">
              <input type="checkbox" checked={isOrg} onChange={(e) => setIsOrg(e.target.checked)} />
              <span>I'm an organization, such as a company, college or group.</span>
            </label>
          )}
          {orgDonor && (
            <div className="form-grid">
              <Field label="Organization name">
                {(p) => <input {...p} autoComplete="organization" required value={form.orgName} onChange={set("orgName")} />}
              </Field>
              <Field label="Organization type">
                {(p) => (
                  <select {...p} value={form.orgType} onChange={set("orgType")}>
                    {["Company", "College", "Office", "Group"].map((type) => <option key={type}>{type}</option>)}
                  </select>
                )}
              </Field>
            </div>
          )}
          <Field label={role === "Donor" && !isOrg ? "Name" : "Contact person"}>
            {(p) => <input {...p} autoComplete="name" required value={form.name} onChange={set("name")} />}
          </Field>
          <Field label="Email">
            {(p) => <input {...p} type="email" autoComplete="username" required value={form.email} onChange={set("email")} />}
          </Field>
          <Field label="Password" hint="At least 8 characters, with upper and lower case letters, a number and a symbol.">
            {(p) => <input {...p} type="password" autoComplete="new-password" minLength={8} required value={form.password} onChange={set("password")} />}
          </Field>
        </fieldset>
        {role === "NGO" && <Notice>Next, you'll add your registration documents. An admin checks them before you can post.</Notice>}
        {error && <Notice tone="bad">{error}</Notice>}
        <div><button className="button" disabled={busy}>{busy ? "Creating account…" : "Create account"}</button></div>
      </form>
    </div>
  );
}
