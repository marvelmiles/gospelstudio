import React from "react";
import ReactDOM from "react-dom/client";
import { RouterProvider, createBrowserRouter } from "react-router-dom";
import "./fonts";
import "./index.css";
import clearEverything, { FRESH_START_MESSAGE } from "./lib/clearEverything";
import { hasIncompatibleDatabase } from "./lib/storage";
import { isAccountsAvailable } from "./lib/apiServer";
import { holdWork } from "./lib/workInProgress";
import { startAppUpdates } from "./features/appUpdate/appUpdate";
import { startChangeJournal } from "./features/sync/syncJournal";
import { PROJECTION_PATHS } from "./lib/projectionPaths";

const isProjectionWindow = PROJECTION_PATHS.includes(window.location.pathname);

/* What the room is looking at must never reload for an update. */
if (isProjectionWindow) holdWork("the big screen window");
startAppUpdates();

const loadRoot = () =>
  isProjectionWindow ? import("./ProjectionApp") : import("./App");

const startAnalyticsSafely = async (): Promise<void> => {
  if (isProjectionWindow) return;
  try {
    const { startAnalytics } = await import("./lib/analytics/analytics");
    startAnalytics();
  } catch {}
};

const bootstrap = async () => {
  const params = new URLSearchParams(window.location.search);

  if (params.has("reset")) {
    await clearEverything();
  } else if (await hasIncompatibleDatabase()) {
    await clearEverything(FRESH_START_MESSAGE);
  }

  if (isAccountsAvailable()) startChangeJournal();

  const [{ default: Root }] = await Promise.all([
    loadRoot(),
    startAnalyticsSafely(),
  ]);
  const router = createBrowserRouter([{ path: "*", element: <Root /> }]);

  ReactDOM.createRoot(document.getElementById("root")!).render(
    <React.StrictMode>
      <RouterProvider router={router} />
    </React.StrictMode>,
  );
};

void bootstrap();
