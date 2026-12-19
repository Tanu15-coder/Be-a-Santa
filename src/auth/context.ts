import { createContext, useContext } from "react";
import type { SessionUser } from "../lib/backend";

export interface Auth {
  /** undefined while the session is loading, null when logged out. */
  user: SessionUser | null | undefined;
  signIn(email: string, password: string): Promise<SessionUser>;
  signOut(): Promise<void>;
}

export const AuthContext = createContext<Auth | null>(null);

export function useAuth(): Auth {
  const auth = useContext(AuthContext);
  if (!auth) throw new Error("useAuth must be used inside AuthProvider");
  return auth;
}

/** Where each role lands after logging in. */
export const homeFor = { NGO: "/ngo", Admin: "/admin", Donor: "/donor", OrgDonor: "/donor" } as const;
