import { useEffect } from "react";
import { z } from "zod";
import { RELAY_PATHS } from "@/contracts/liveRelay";
import { apiServerUrl } from "../../lib/apiServer";
import {
  readDeviceSetting,
  writeDeviceSetting,
} from "../../lib/deviceSettings";
import { relayServerUrl } from "../../lib/relayServer";
import {
  CHECK_INTERVAL_MS,
  createServerWaker,
  type ServerAddress,
  type ServerName,
} from "./serverWake";

const API_HEALTH_PATH = "/healthz";
/* A sleeping server takes about a minute to answer. */
const REQUEST_TIMEOUT_MS = 90 * 1000;
const SETTING_PREFIX = "server-wake:";

const configuredServers = (): ServerAddress[] => {
  const api = apiServerUrl();
  const relay = relayServerUrl();
  return [
    ...(api
      ? [{ name: "api" as const, healthUrl: `${api}${API_HEALTH_PATH}` }]
      : []),
    ...(relay
      ? [{ name: "relay" as const, healthUrl: `${relay}${RELAY_PATHS.health}` }]
      : []),
  ];
};

/* Kept in memory too, for browsers that block storage. */
const wakes = new Map<ServerName, number>();

const lastWakeOf = (name: ServerName): number =>
  Math.max(
    wakes.get(name) ?? 0,
    readDeviceSetting(`${SETTING_PREFIX}${name}`, z.number(), 0),
  );

const saveWake = (name: ServerName, at: number): void => {
  wakes.set(name, at);
  writeDeviceSetting(`${SETTING_PREFIX}${name}`, at);
};

/* Only reaching the server matters, so the answer is never read. */
const send = async (healthUrl: string): Promise<void> => {
  await fetch(healthUrl, {
    mode: "no-cors",
    credentials: "omit",
    cache: "no-store",
    signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
  });
};

/** Keeps the free servers awake for everyone while at least one person has the app open. */
export const useServerWake = (): void => {
  useEffect(() => {
    const servers = configuredServers();
    if (!import.meta.env.PROD || servers.length === 0) return;

    const check = createServerWaker({
      servers,
      isOnline: () => navigator.onLine,
      now: () => Date.now(),
      lastWakeOf,
      saveWake,
      send,
    });
    const checkNow = () => void check();

    checkNow();
    const timer = window.setInterval(checkNow, CHECK_INTERVAL_MS);
    window.addEventListener("online", checkNow);
    document.addEventListener("visibilitychange", checkNow);

    return () => {
      window.clearInterval(timer);
      window.removeEventListener("online", checkNow);
      document.removeEventListener("visibilitychange", checkNow);
    };
  }, []);
};
