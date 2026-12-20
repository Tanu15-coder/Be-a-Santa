import { createBrowserRouter, Link, RouterProvider, type RouteObject } from "react-router-dom";
import { AuthProvider } from "./auth/AuthProvider";
import { PageHeader } from "./components/ui";
import { AppShell } from "./layout/AppShell";

// Each src/pages/<folder>/routes.tsx default-exports its own routes, so nobody has to edit this file.
const modules = import.meta.glob<{ default: RouteObject[] }>("./pages/*/routes.tsx", { eager: true });

function NotFound() {
  return (
    <PageHeader title="This page isn't here yet">
      Check the address, or <Link to="/">go to the home page</Link>.
    </PageHeader>
  );
}

const router = createBrowserRouter([
  {
    element: <AppShell />,
    children: [...Object.values(modules).flatMap((m) => m.default), { path: "*", element: <NotFound /> }],
  },
]);

export default function App() {
  return (
    <AuthProvider>
      <RouterProvider router={router} />
    </AuthProvider>
  );
}
