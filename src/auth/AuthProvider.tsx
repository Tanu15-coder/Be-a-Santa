import { useEffect, useMemo, useState, type ReactNode } from "react";
import { backend, type SessionUser } from "../lib/backend";
import { AuthContext, type Auth } from "./context";

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<SessionUser | null | undefined>(undefined);

  useEffect(() => {
    backend.getSession().then(setUser, () => setUser(null));
  }, []);

  const auth = useMemo<Auth>(
    () => ({
      user,
      async signIn(email, password) {
        const next = await backend.signIn(email, password);
        setUser(next);
        return next;
      },
      async signOut() {
        await backend.signOut();
        setUser(null);
      },
    }),
    [user],
  );

  return <AuthContext.Provider value={auth}>{children}</AuthContext.Provider>;
}
