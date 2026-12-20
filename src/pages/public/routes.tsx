import type { RouteObject } from "react-router-dom";
import { EntryPage } from "./EntryPage";
import { Home } from "./Home";
import { Leaderboard } from "./Leaderboard";
import { NgoPage } from "./NgoPage";
import { Ngos } from "./Ngos";
import { SantaFund } from "./SantaFund";
import { Wishes } from "./Wishes";
import "./public.css";

const routes: RouteObject[] = [
  { path: "/", element: <Home /> },
  { path: "/wishes", element: <Wishes /> },
  { path: "/wishes/:id", element: <EntryPage /> },
  { path: "/needs/:id", element: <EntryPage /> },
  { path: "/ngos", element: <Ngos /> },
  { path: "/ngos/:id", element: <NgoPage /> },
  { path: "/leaderboard", element: <Leaderboard /> },
  { path: "/santa-fund", element: <SantaFund /> },
];

export default routes;
