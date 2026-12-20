import { Outlet, type RouteObject } from "react-router-dom";
import { RequireRole } from "../../auth/RequireRole";
import { Approvals } from "./Approvals";
import { DemoClock } from "./DemoClock";
import { Overview } from "./Overview";
import { Review } from "./Review";
import { SantaFund } from "./SantaFund";

const routes: RouteObject[] = [
  {
    path: "/admin",
    element: <RequireRole roles={["Admin"]}><Outlet /></RequireRole>,
    children: [
      { index: true, element: <Overview /> },
      { path: "approvals", element: <Approvals /> },
      { path: "review", element: <Review /> },
      { path: "fund", element: <SantaFund /> },
      { path: "clock", element: <DemoClock /> },
    ],
  },
];

export default routes;
