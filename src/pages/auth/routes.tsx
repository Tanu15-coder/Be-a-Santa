import type { RouteObject } from "react-router-dom";
import { Login } from "./Login";
import { Signup } from "./Signup";

const routes: RouteObject[] = [
  { path: "/login", element: <Login /> },
  { path: "/signup", element: <Signup /> },
];

export default routes;
