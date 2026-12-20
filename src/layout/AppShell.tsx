import { Link, NavLink, Outlet, ScrollRestoration, useLocation, useMatches, useNavigate } from "react-router-dom";
import { homeFor, useAuth } from "../auth/context";
import { Drift, MittenLogo } from "../components/winter/Decor";
import { Reindeer } from "../components/winter/Reindeer";
import { WinterSwitch } from "../components/winter/WinterSwitch";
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

// NGOs ask for help rather than give it, so they see their own pages instead of the donor ones.
const NGO_LINKS: NavItem[] = [
  { to: "/ngo", label: "Dashboard", end: true },
  { to: "/ngo/needs", label: "My wishes and demands" },
  { to: "/ngo/new", label: "Post a need" },
  { to: "/ngo/profile", label: "Profile" },
];

const HEADER_LINKS: Record<Role, NavItem[]> = {
  Donor: [...PUBLIC_LINKS, { to: "/me", label: "My gifts" }],
  NGO: NGO_LINKS,
  Admin: [...PUBLIC_LINKS, { to: "/admin", label: "Admin", end: true }],
};

const CONSOLE_LINKS: Record<"NGO" | "Admin", NavItem[]> = {
  NGO: NGO_LINKS,
  Admin: [
    { to: "/admin", label: "Overview", end: true },
    { to: "/admin/approvals", label: "Approvals" },
    { to: "/admin/review", label: "Proof review" },
    { to: "/admin/fund", label: "Santa Fund" },
    { to: "/admin/clock", label: "Demo Clock" },
  ],
};

function Brand({ to }: { to: string }) {
  return (
    <Link to={to} className="brand">
      <MittenLogo />
      <span>Be a Santa</span>
    </Link>
  );
}

function Links({ items }: { items: NavItem[] }) {
  return items.map((link) => (
    <NavLink key={link.to} to={link.to} end={link.end}>{link.label}</NavLink>
  ));
}

function SampleBar() {
  return usingMocks ? <p className="mock-bar">Sample data. Nothing here is saved to AWS yet.</p> : null;
}

function LostReindeer() {
  const matches = useMatches();
  const lost = matches.length > 0 && "*" in matches[matches.length - 1].params;
  return lost ? <div className="lost"><Reindeer pose="map" /></div> : null;
}

export function AppShell() {
  const { user, signOut } = useAuth();
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const leave = () => void signOut().then(() => navigate("/"));
  const inConsole = /^\/(ngo|admin)(\/|$)/.test(pathname);

  if (user && user.role !== "Donor" && inConsole) {
    return (
      <div className="console">
        <a className="skip-link" href="#main">Skip to content</a>
        <div className="sidebar">
          <Brand to={homeFor[user.role]} />
          <p className="sidebar-role">{user.role === "NGO" ? "NGO workshop" : "Admin workshop"}</p>
          <nav aria-label="Main"><Links items={CONSOLE_LINKS[user.role]} /></nav>
          <div className="account">
            <span title={user.email}>{user.name}</span>
            <button type="button" onClick={leave}>Log out</button>
          </div>
        </div>
        <div className="console-page">
          <SampleBar />
          <main id="main" tabIndex={-1}><Outlet /></main>
        </div>
        <ScrollRestoration />
      </div>
    );
  }

  return (
    <div className="site">
      <a className="skip-link" href="#main">Skip to content</a>
      <div className="topbar">
        <div className="topbar-inner">
          <Brand to="/" />
          <nav aria-label="Main"><Links items={user ? HEADER_LINKS[user.role] : PUBLIC_LINKS} /></nav>
          <div className="account">
            {user && (
              <>
                <span title={user.email}>{user.name}</span>
                <button type="button" onClick={leave}>Log out</button>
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
      <SampleBar />
      <main id="main" tabIndex={-1}>
        <LostReindeer />
        <Outlet />
      </main>
      <footer className="footer">
        <Drift />
        <div className="footer-inner">
          <div>
            <Brand to="/" />
            <p>One priced need, funded by you, with a photo when it arrives.</p>
          </div>
          <nav aria-label="Footer"><Links items={user?.role === "NGO" ? NGO_LINKS : PUBLIC_LINKS} /></nav>
          <WinterSwitch />
        </div>
      </footer>
      <ScrollRestoration />
    </div>
  );
}
