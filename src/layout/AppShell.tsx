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
  Donor: [...PUBLIC_LINKS, { to: "/me", label: "My gifts" }],
  NGO: [
    { to: "/ngo", label: "Dashboard", end: true },
    { to: "/ngo/profile", label: "Profile" },
    { to: "/wishes", label: "Wishes" },
  ],
  Admin: [
    { to: "/admin", label: "Approvals", end: true },
    { to: "/admin/review", label: "Proof review" },
    { to: "/admin/fund", label: "Santa Fund" },
    { to: "/admin/clock", label: "Demo clock" },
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
      <footer className="site-footer">
        <div className="knit" aria-hidden="true" />
        <div className="site-footer-inner">
          <div>
            <p className="brand">Be a Santa</p>
            <p>Fund one real need of an NGO or a person in its care, and see proof that it arrived.</p>
          </div>
          <nav aria-label="Footer">
            <Link to="/wishes">Wishes</Link>
            <Link to="/leaderboard">Leaderboard</Link>
            <Link to="/signup">Post needs for an NGO</Link>
            <Link to="/ngos">NGOs</Link>
            <Link to="/santa-fund">Santa Fund</Link>
            {!user && <Link to="/login">Log in</Link>}
          </nav>
        </div>
      </footer>
    </>
  );
}
