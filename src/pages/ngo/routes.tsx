import { Outlet, type RouteObject } from "react-router-dom";
import { RequireRole } from "../../auth/RequireRole";
import { Dashboard } from "./Dashboard";
import { MyNeeds } from "./MyNeeds";
import { PostEntry } from "./PostEntry";
import { Profile } from "./Profile";
import { Register } from "./Register";

const routes: RouteObject[] = [
  {
    path: "/ngo",
    element: <RequireRole roles={["NGO"]}><Outlet /></RequireRole>,
    children: [
      { index: true, element: <Dashboard /> },
      { path: "needs", element: <MyNeeds /> },
      { path: "register", element: <Register /> },
      { path: "profile", element: <Profile /> },
      { path: "new", element: <PostEntry /> },
    ],
  },
];

export default routes;
