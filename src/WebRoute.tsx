import {
  createBrowserRouter,
  Navigate,
  Outlet,
  RouterProvider,
  useLocation,
} from "react-router-dom";

import { lazy, Suspense, useEffect, type ComponentType, type LazyExoticComponent } from "react";

import { useAuth } from "@/context/AuthContext";
import AppShell from "@/layout/AppShell";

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

const Dashboard = lazy(pageFiles.dashboard);
const History = lazy(pageFiles.history);
const Income = lazy(pageFiles.income);
const Compare = lazy(pageFiles.compare);
const SpendingCategory = lazy(pageFiles.spendingCategory);
const SpendingTitle = lazy(pageFiles.spendingTitle);
const Analytics = lazy(pageFiles.analytics);
const Settings = lazy(pageFiles.settings);
const Themes = lazy(pageFiles.themes);
const Login = lazy(pageFiles.login);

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
 * The fallback is an empty area (the shell, top bar and tabs stay visible).
 *
 * @param {LazyExoticComponent<ComponentType>} Page - The lazy page component.
 * @returns {JSX.Element} The page inside a Suspense boundary.
 */
const page = (Page: LazyExoticComponent<ComponentType>) => (
  <Suspense fallback={<div className="min-h-[50vh]" aria-busy="true" />}>
    <Page />
  </Suspense>
);

/**
 * ProtectedRoute
 *
 * Wraps child routes and redirects to /login if the user is not authenticated.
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
 * Wraps public routes and redirects to / if the user is already authenticated.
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
 *
 * @returns {import("react-router-dom").Router} The configured browser router.
 */
const buildRouter = () => {
  return createBrowserRouter([
    {
      element: <ProtectedRoute />,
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
      children: [
        { path: "/login", element: page(Login) },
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
