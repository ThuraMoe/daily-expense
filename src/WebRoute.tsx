import {
  createBrowserRouter,
  Navigate,
  Outlet,
  RouterProvider,
  useLocation,
  useRouteError,
} from "react-router-dom";

import { Component, lazy, Suspense, useEffect, type ComponentType, type LazyExoticComponent, type ReactNode } from "react";

import { useAuth } from "@/context/AuthContext";
import AppShell from "@/layout/AppShell";
import DemoStart from "@/demo/DemoStart";

// Each page is its own file, loaded when it is first opened, so the first screen
// downloads less. After the first screen shows, the other pages load quietly in
// the background (see preloadPages), so switching tabs stays instant and works offline.
const pageFiles = {
  dashboard: () => import("@/pages/Dashboard"),
  history: () => import("@/pages/History/index"),
  income: () => import("@/pages/Income/index"),
  compare: () => import("@/pages/Compare/index"),
  spendingCategory: () => import("@/pages/Spending/CategoryPage"),
  spendingTitle: () => import("@/pages/Spending/TitlePage"),
  analytics: () => import("@/pages/Analytics"),
  settings: () => import("@/pages/Settings"),
  themes: () => import("@/pages/Themes"),
  login: () => import("@/pages/Login"),
};

/** Marks that the app already reloaded once to pick up a new version (stops a reload loop). */
const RELOADED_KEY = "app-reloaded-for-update";

/**
 * reloadOnceForUpdate
 *
 * After a new version is put online, an open tab (or an old saved copy) can still ask for
 * page files from the old version, which no longer exist. Reloading once fetches the new
 * page and its new files. It reloads only once per tab session, so it never loops.
 *
 * @returns {boolean} True when a reload has started.
 */
function reloadOnceForUpdate(): boolean {
  try {
    if (sessionStorage.getItem(RELOADED_KEY)) return false;
    sessionStorage.setItem(RELOADED_KEY, "1");
  } catch {
    return false;
  }
  window.location.reload();
  return true;
}

/**
 * openPage
 *
 * Loads a page file when the page is opened. If the file cannot be loaded (usually an old
 * version's file after an update), the app reloads once to get the new version; if that
 * already happened, the error goes on to PageLoadBoundary, which offers a reload button.
 *
 * @param {() => Promise<{ default: ComponentType }>} load - The page file loader.
 * @returns {() => Promise<{ default: ComponentType }>} The same loader with the reload step.
 */
const openPage = (load: () => Promise<{ default: ComponentType }>) => () =>
  load().catch((err: unknown) => {
    if (reloadOnceForUpdate()) return new Promise<never>(() => undefined);
    throw err;
  });

// Vite reports a file it could not load ahead of time; treat it the same way.
if (typeof window !== "undefined") {
  window.addEventListener("vite:preloadError", (event) => {
    if (reloadOnceForUpdate()) event.preventDefault();
  });
  // The page loaded fine: a later update may reload once again.
  window.setTimeout(() => {
    try {
      sessionStorage.removeItem(RELOADED_KEY);
    } catch {
      /* storage blocked: nothing to clear */
    }
  }, 10_000);
}

const Dashboard = lazy(openPage(pageFiles.dashboard));
const History = lazy(openPage(pageFiles.history));
const Income = lazy(openPage(pageFiles.income));
const Compare = lazy(openPage(pageFiles.compare));
const SpendingCategory = lazy(openPage(pageFiles.spendingCategory));
const SpendingTitle = lazy(openPage(pageFiles.spendingTitle));
const Analytics = lazy(openPage(pageFiles.analytics));
const Settings = lazy(openPage(pageFiles.settings));
const Themes = lazy(openPage(pageFiles.themes));
const Login = lazy(openPage(pageFiles.login));

/**
 * PageLoadBoundary
 *
 * If a page still cannot be opened after the one automatic reload, shows a short message
 * with a Reload button in place of a blank white page.
 */
class PageLoadBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  render() {
    if (!this.state.failed) return this.props.children;
    return (
      <div role="alert" className="flex min-h-[50vh] flex-col items-center justify-center gap-3 px-6 text-center">
        <p className="text-lg font-bold text-foreground">This page could not open</p>
        <p className="text-[15px] text-muted-foreground">A new version may be out. Reload to get it.</p>
        <button
          type="button"
          onClick={() => window.location.reload()}
          className="h-11 rounded-2xl bg-blue px-6 font-semibold text-white"
        >
          Reload
        </button>
      </div>
    );
  }
}

/**
 * isOldFileError
 *
 * Tells whether an error means a page file could not be downloaded (usually an old
 * version's file after an update). Chrome, Safari and Firefox word it differently.
 *
 * @param {unknown} error - The error that stopped the page.
 * @returns {boolean} True for a file that could not be loaded.
 */
function isOldFileError(error: unknown): boolean {
  const text = error instanceof Error ? `${error.name} ${error.message}` : String(error ?? "");
  return /dynamically imported module|importing a module script failed|unable to preload|failed to load module script/i.test(text);
}

/**
 * RouteErrorPage
 *
 * Shown in place of React Router's developer error page when anything on a page fails.
 * If the cause is a file of an older version, the app first reloads once by itself
 * (never in a loop, see reloadOnceForUpdate); otherwise it offers a Reload button.
 *
 * @returns {JSX.Element} A short message with a Reload button.
 */
const RouteErrorPage = () => {
  const error = useRouteError();
  const oldFile = isOldFileError(error);

  useEffect(() => {
    console.error(error);
    if (oldFile) reloadOnceForUpdate();
  }, [error, oldFile]);

  return (
    <div role="alert" className="flex min-h-dvh flex-col items-center justify-center gap-3 bg-page px-6 text-center">
      <p className="text-lg font-bold text-foreground">{oldFile ? "This page could not open" : "Something went wrong"}</p>
      <p className="text-[15px] text-muted-foreground">
        {oldFile ? "A new version may be out. Reload to get it." : "Reload to try again."}
      </p>
      <button
        type="button"
        onClick={() => window.location.reload()}
        className="h-11 rounded-2xl bg-blue px-6 font-semibold text-white"
      >
        Reload
      </button>
    </div>
  );
};

/**
 * preloadPages
 *
 * Loads every page file in the background once the browser is idle, so later
 * tab switches do not wait for a download (and the files are saved for offline use).
 */
function preloadPages() {
  const run = () => Object.values(pageFiles).forEach((load) => load().catch(() => undefined));
  if ("requestIdleCallback" in window) window.requestIdleCallback(run, { timeout: 3000 });
  else setTimeout(run, 1500);
}

/**
 * page
 *
 * Wraps a lazily loaded page so it can show while its file is still loading.
 * The fallback is an empty area (the shell, top bar and tabs stay visible). If the
 * file cannot be loaded at all, PageLoadBoundary shows a Reload button.
 *
 * @param {LazyExoticComponent<ComponentType>} Page - The lazy page component.
 * @returns {JSX.Element} The page inside a Suspense boundary.
 */
const page = (Page: LazyExoticComponent<ComponentType>) => (
  <PageLoadBoundary>
    <Suspense fallback={<div className="min-h-[50vh]" aria-busy="true" />}>
      <Page />
    </Suspense>
  </PageLoadBoundary>
);

/**
 * ProtectedRoute
 *
 * Wraps child routes and redirects to /login if the user is not authenticated.
 * In demo mode the made-up demo account counts as signed in (see AuthContext).
 *
 * @returns {JSX.Element} The child outlet if authenticated, or a redirect to /login.
 */
const ProtectedRoute = () => {
  const { currentUser } = useAuth();

  if (!currentUser) {
    return <Navigate to="/login" replace />;
  }

  return <Outlet />;
};

/**
 * PublicRoute
 *
 * Wraps public routes (/login, /demo) and redirects to / if the user is already
 * authenticated or the demo is on.
 *
 * @returns {JSX.Element} The child outlet if not authenticated, or a redirect to /.
 */
const PublicRoute = () => {
  const { currentUser } = useAuth();

  if (currentUser) {
    return <Navigate to="/" replace />;
  }

  return <Outlet />;
};

/**
 * RedirectToHistory
 *
 * Sends old /expenses links to /history, keeping any query string.
 *
 * @returns {JSX.Element} A redirect to /history.
 */
const RedirectToHistory = () => {
  const { search } = useLocation();
  return <Navigate to={`/history${search}`} replace />;
};

/**
 * buildRouter
 *
 * Creates the React Router 7 browser router with all app routes.
 * Protected routes are wrapped with ProtectedRoute, public routes with PublicRoute.
 * Layout is handled by AppShell, which now provides the shared sidebar and header.
 * Any error on a page shows RouteErrorPage, never React Router's developer page.
 *
 * @returns {import("react-router-dom").Router} The configured browser router.
 */
const buildRouter = () => {
  return createBrowserRouter([
    {
      element: <ProtectedRoute />,
      errorElement: <RouteErrorPage />,
      children: [
        {
          element: <AppShell />,
          children: [
            { path: "/", element: page(Dashboard) },
            { path: "/history", element: page(History) },
            { path: "/expenses", element: <RedirectToHistory /> },
            { path: "/income", element: page(Income) },
            { path: "/compare", element: page(Compare) },
            { path: "/spending/:category", element: page(SpendingCategory) },
            { path: "/spending/:category/title", element: page(SpendingTitle) },
            { path: "/analytics", element: page(Analytics) },
            { path: "/settings", element: page(Settings) },
            { path: "/settings/themes", element: page(Themes) },
          ],
        },
      ],
    },
    {
      element: <PublicRoute />,
      errorElement: <RouteErrorPage />,
      children: [
        { path: "/login", element: page(Login) },
        // Try the app without signing in (sample data in this tab only).
        { path: "/demo", element: <DemoStart /> },
      ],
    },
  ]);
};

/**
 * WebRoute
 *
 * Renders the configured router via RouterProvider, and starts loading the other
 * page files in the background after the first screen.
 * This should be used once at the top level of the app.
 *
 * @returns {JSX.Element} The routing provider for the application.
 */
const WebRoute = () => {
  const router = buildRouter();

  useEffect(preloadPages, []);

  return <RouterProvider router={router} />;
};

export default WebRoute;
