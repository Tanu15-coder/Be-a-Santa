import type { ReactNode } from "react";
import { Link, Navigate, useLocation } from "react-router-dom";
import { Loading, Notice } from "../components/ui";
import type { Role } from "../types/models";
import { homeFor, useAuth } from "./context";

/** Hides a page from other roles. The real protection is the access rules on the server. */
export function RequireRole({ roles, children }: { roles: Role[]; children: ReactNode }) {
  const { user } = useAuth();
  const location = useLocation();

  if (user === undefined) return <Loading />;
  if (user === null) return <Navigate to="/login" replace state={{ from: location.pathname }} />;
  if (!roles.includes(user.role)) {
    return (
      <Notice tone="warn" title="This page is for a different kind of account">
        You are logged in as {user.email}. <Link to={homeFor[user.role]}>Go to your dashboard</Link>
      </Notice>
    );
  }
  return children;
}
