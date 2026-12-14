import type { SessionTokens } from "@/contracts/authContract";

/** When this device's session ends, on this device's own clock. Undefined when the API didn't say. */
export const sessionEndOf = (
  { sessionExpiresInSeconds }: SessionTokens,
  now = Date.now(),
): number | undefined =>
  sessionExpiresInSeconds === undefined
    ? undefined
    : now + sessionExpiresInSeconds * 1000;

export const hasTimedOut = (
  sessionEndsAt: number | undefined,
  now = Date.now(),
): boolean => sessionEndsAt !== undefined && sessionEndsAt <= now;
