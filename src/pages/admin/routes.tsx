import { Outlet, type RouteObject } from "react-router-dom";
import { RequireRole } from "../../auth/RequireRole";
import { Approvals } from "./Approvals";
import { DemoClock } from "./DemoClock";
import { Review } from "./Review";

const routes: RouteObject[] = [
  {
    path: "/admin",
    element: <RequireRole roles={["Admin"]}><Outlet /></RequireRole>,
    children: [
      { index: true, element: <Approvals /> },
      { path: "review", element: <Review /> },
      { path: "clock", element: <DemoClock /> },
    ],
  },
];

export default routes;
