import { useState, type FormEvent } from "react";
import { Link, Navigate, useLocation, useNavigate } from "react-router-dom";
import { homeFor, useAuth } from "../../auth/context";
import { Field, Notice, PageHeader } from "../../components/ui";
import { useAction } from "../../components/useLoad";
import { usingMocks } from "../../lib/backend";

export function Login() {
  const { user, signIn } = useAuth();
  const navigate = useNavigate();
  const state = useLocation().state as { from?: string; confirmed?: boolean; email?: string } | null;
  const [email, setEmail] = useState(state?.email ?? "");
  const [password, setPassword] = useState("");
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
    <div className="narrow">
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
        <Field label="Password">
          {(p) => <input {...p} type="password" autoComplete="current-password" required value={password} onChange={(e) => setPassword(e.target.value)} />}
        </Field>
        {error && <Notice tone="bad">{error}</Notice>}
        <div><button className="button" disabled={busy}>{busy ? "Logging in…" : "Log in"}</button></div>
      </form>
    </div>
  );
}
