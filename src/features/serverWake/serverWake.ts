const MINUTE_MS = 60 * 1000;

/* Render puts a free server to sleep after 15 minutes without a request. */
export const WAKE_INTERVAL_MS = 10 * MINUTE_MS;
export const CHECK_INTERVAL_MS = MINUTE_MS;

export type ServerName = "api" | "relay";

export interface ServerAddress {
  name: ServerName;
  healthUrl: string;
}

interface ServerWakerOptions {
  servers: readonly ServerAddress[];
  isOnline: () => boolean;
  now: () => number;
  /** When any tab of this browser last sent a request to the server. */
  lastWakeOf: (name: ServerName) => number;
  saveWake: (name: ServerName, at: number) => void;
  send: (healthUrl: string) => Promise<void>;
}

/** Returns a check that sends a request to each server that is due for one. */
export const createServerWaker = ({
  servers,
  isOnline,
  now,
  lastWakeOf,
  saveWake,
  send,
}: ServerWakerOptions): (() => Promise<void>) => {
  const isDue = ({ name }: ServerAddress): boolean => {
    const elapsedMs = now() - lastWakeOf(name);
    /* A negative time means the device's clock was moved back. */
    return elapsedMs < 0 || elapsedMs >= WAKE_INTERVAL_MS;
  };

  return async () => {
    if (!isOnline()) return;
    await Promise.all(
      servers.filter(isDue).map(({ name, healthUrl }) => {
        saveWake(name, now());
        return send(healthUrl).catch(() => {});
      }),
    );
  };
};
