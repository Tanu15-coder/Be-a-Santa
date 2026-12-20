import { useState, type FormEvent } from "react";
import { Link, Navigate, useLocation, useNavigate } from "react-router-dom";
import { homeFor, useAuth } from "../../auth/context";
import { Field, Notice, PageHeader } from "../../components/ui";
import { useAction } from "../../components/useLoad";
import { Reindeer } from "../../components/winter/Reindeer";
import { usingMocks } from "../../lib/backend";
import { Gate, PasswordField, type Eyes } from "./parts";

const SPEECH: Record<Eyes, string> = { open: "Welcome back!", covered: "I'm not looking!", peek: "Just one peek" };

export function Login() {
  const { user, signIn } = useAuth();
  const navigate = useNavigate();
  const state = useLocation().state as { from?: string; confirmed?: boolean; email?: string } | null;
  const [email, setEmail] = useState(state?.email ?? "");
  const [password, setPassword] = useState("");
  const [eyes, setEyes] = useState<Eyes>("open");
  const { busy, error, run } = useAction();

  if (user && !busy) return <Navigate to={state?.from ?? homeFor[user.role]} replace />;

  function submit(event: FormEvent) {
    event.preventDefault();
    void run(async () => {
      const next = await signIn(email.trim(), password);
      navigate(state?.from ?? homeFor[next.role], { replace: true });
    });
  }

  return (
    <Gate speech={SPEECH[eyes]} eyes={eyes} art={<Reindeer pose="hiding" />}>
      <PageHeader title="Log in">New here? <Link to="/signup">Create an account</Link></PageHeader>
      <form className="form" onSubmit={submit}>
        {state?.confirmed && <Notice tone="good">Your email is confirmed. Log in to continue.</Notice>}
        {usingMocks && (
          <Notice title="Sample accounts">
            ngo@example.com, admin@example.com or donor@example.com, with any password.
          </Notice>
        )}
        <Field label="Email">
          {(p) => <input {...p} type="email" autoComplete="username" required value={email} onChange={(e) => setEmail(e.target.value)} />}
        </Field>
        <PasswordField value={password} autoComplete="current-password" onChange={setPassword} onEyes={setEyes} />
        {error && <Notice tone="bad">{error}</Notice>}
        <div><button className="button" disabled={busy}>{busy ? "Logging in…" : "Log in"}</button></div>
      </form>
    </Gate>
  );
}
