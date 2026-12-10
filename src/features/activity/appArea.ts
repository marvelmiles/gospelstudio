import type { AppArea } from "@/contracts/activityContract";
import routes from "../../routes";

const AREA_PREFIXES: readonly (readonly [string, AppArea])[] = [
  [routes.billing(), "billing"],
  [routes.usage(), "billing"],
  [routes.syncActivity(), "settings"],
  [routes.account(), "account"],
  [routes.pricing(), "pricing"],
  [routes.manuscripts(), "manuscripts"],
  [routes.bible(), "bible"],
  [routes.passages(), "scripture"],
  [routes.images(), "images"],
  [routes.videos(), "videos"],
  [routes.sounds(), "audio"],
  [routes.themes(), "themes"],
  [routes.studio(), "studio"],
  [routes.cameraShare(), "camera"],
  [routes.share(), "share"],
];

const isWithin = (pathname: string, prefix: string): boolean =>
  pathname === prefix || pathname.startsWith(`${prefix}/`);

export const areaOfPath = (pathname: string): AppArea => {
  if (pathname === routes.dashboard()) return "dashboard";
  const match = AREA_PREFIXES.find(([prefix]) => isWithin(pathname, prefix));
  return match ? match[1] : "other";
};

export const currentAreaOf = (
  pathname: string,
  isPresenting: boolean,
): AppArea => (isPresenting ? "presentation" : areaOfPath(pathname));
