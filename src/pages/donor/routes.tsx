import type { RouteObject } from "react-router-dom";
import { RequireRole } from "../../auth/RequireRole";
import { MyGifts } from "./MyGifts";

const routes: RouteObject[] = [
  { path: "/me", element: <RequireRole roles={["Donor"]}><MyGifts /></RequireRole> },
];

export default routes;
