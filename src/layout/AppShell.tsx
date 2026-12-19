import { Link, NavLink, Outlet, useNavigate } from "react-router-dom";
import { homeFor, useAuth } from "../auth/context";
import { usingMocks } from "../lib/backend";
import type { Role } from "../types/models";

interface NavItem {
  to: string;
  label: string;
  end?: boolean;
}

const PUBLIC_LINKS: NavItem[] = [
  { to: "/wishes", label: "Wishes" },
  { to: "/ngos", label: "NGOs" },
  { to: "/leaderboard", label: "Leaderboard" },
  { to: "/santa-fund", label: "Santa Fund" },
];

const ROLE_LINKS: Record<Role, NavItem[]> = {
  Donor: [...PUBLIC_LINKS, { to: "/donor", label: "My gifts" }],
  OrgDonor: [...PUBLIC_LINKS, { to: "/donor", label: "Our gifts" }],
  NGO: [
    { to: "/ngo", label: "Dashboard", end: true },
    { to: "/ngo/profile", label: "Profile" },
    { to: "/wishes", label: "Wishes" },
  ],
  Admin: [
    { to: "/admin", label: "Approvals", end: true },
    { to: "/admin/review", label: "Review" },
    { to: "/admin/clock", label: "Demo clock" },
    { to: "/santa-fund", label: "Santa Fund" },
  ],
};

export function AppShell() {
  const { user, signOut } = useAuth();
  const navigate = useNavigate();
  const links = user ? ROLE_LINKS[user.role] : PUBLIC_LINKS;

  return (
    <>
      <a className="skip-link" href="#main">Skip to content</a>
      <div className="topbar">
        <div className="topbar-inner">
          <Link to={user ? homeFor[user.role] : "/"} className="brand">Be a Santa</Link>
          <nav aria-label="Main">
            {links.map((link) => (
              <NavLink key={link.to} to={link.to} end={link.end}>{link.label}</NavLink>
            ))}
          </nav>
          <div className="account">
            {user && (
              <>
                <span title={user.email}>{user.name}</span>
                <button type="button" onClick={() => signOut().then(() => navigate("/"))}>Log out</button>
              </>
            )}
            {user === null && (
              <>
                <Link to="/login">Log in</Link>
                <Link to="/signup" className="button button-small">Sign up</Link>
              </>
            )}
          </div>
        </div>
      </div>
      {usingMocks && <p className="mock-bar">Sample data. Nothing here is saved to AWS yet.</p>}
      <main id="main" tabIndex={-1}>
        <Outlet />
      </main>
    </>
  );
}
