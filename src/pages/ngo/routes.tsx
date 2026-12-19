import { Outlet, type RouteObject } from "react-router-dom";
import { RequireRole } from "../../auth/RequireRole";
import { Dashboard } from "./Dashboard";
import { PostEntry } from "./PostEntry";
import { Profile } from "./Profile";
import { Register } from "./Register";

const routes: RouteObject[] = [
  {
    path: "/ngo",
    element: <RequireRole roles={["NGO"]}><Outlet /></RequireRole>,
    children: [
      { index: true, element: <Dashboard /> },
      { path: "register", element: <Register /> },
      { path: "profile", element: <Profile /> },
      { path: "post/demand", element: <PostEntry key="Demand" kind="Demand" /> },
      { path: "post/wish", element: <PostEntry key="Wish" kind="Wish" /> },
    ],
  },
];

export default routes;
