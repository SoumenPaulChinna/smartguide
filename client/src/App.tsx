import type { ComponentType, ReactElement } from "react";
import { BrowserRouter, Navigate, Outlet, Route, Routes } from "react-router-dom";
import Brand from "./components/Brand";
import ErrorBoundary from "./components/ErrorBoundary";
import NotFound from "./components/NotFound";
import StatusBanner from "./components/StatusBanner";
import { SessionProvider, useSession } from "./session";

// Every features/<name>/routes.tsx is picked up automatically.
type FeatureRoute = { path: string; element: ReactElement; protected?: boolean };
const routeFiles = import.meta.glob<{ default: FeatureRoute[] }>("./features/*/routes.tsx", { eager: true });
const routes = Object.values(routeFiles).flatMap((m) => m.default);

// Optional parts of the logged-in layout. A feature adds one by creating the file.
const pick = (files: Record<string, { default: ComponentType }>) => Object.values(files)[0]?.default;
const Sidebar = pick(import.meta.glob<{ default: ComponentType }>("./features/*/Sidebar.tsx", { eager: true }));
const TopTools = pick(import.meta.glob<{ default: ComponentType }>("./features/*/TopTools.tsx", { eager: true }));
// features/<name>/HeaderWidget.tsx is shown at the right of the top bar (user name, log out).
const widgetFiles = import.meta.glob<{ default: ComponentType }>("./features/*/HeaderWidget.tsx", { eager: true });
const widgets = Object.values(widgetFiles).map((m) => m.default);

function Layout() {
  const { session } = useSession();
  if (!session) return <Navigate to="/login" replace />;
  return (
    <div className="app">
      <header className="top">
        <Brand />
        <div className="tools">{TopTools && <TopTools />}</div>
        <div className="who">{widgets.map((Widget, i) => <Widget key={i} />)}</div>
      </header>
      <div className={"body" + (Sidebar ? "" : " nosb")}>
        {Sidebar && <Sidebar />}
        <main className="wrap"><ErrorBoundary><Outlet /></ErrorBoundary></main>
      </div>
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
    <SessionProvider>
      <BrowserRouter>
        <StatusBanner />
        <Routes>
          {routes.filter((r) => !r.protected).map((r) => <Route key={r.path} path={r.path} element={r.element} />)}
          <Route element={<Layout />}>
            {routes.filter((r) => r.protected).map((r) => <Route key={r.path} path={r.path} element={r.element} />)}
            <Route path="*" element={<NotFound />} />
          </Route>
        </Routes>
      </BrowserRouter>
    </SessionProvider>
    </ErrorBoundary>
  );
}
