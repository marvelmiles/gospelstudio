import type { Account } from "@/contracts/accountContract";
import { API_ERROR_CODES } from "@/contracts/apiErrors";
import type { AuthSession, SessionTokens } from "@/contracts/authContract";
import { deepEqual } from "../../../lib/equality";
import { ApiRequestError } from "../../../lib/jsonApi";
import { UserFacingError } from "../../../lib/userProblem";
import { withWebLock } from "../../../lib/webLocks";
import { useStore } from "../../../store/useStore";
import { endSession, refreshSession } from "../api/authApi";
import { announceToOtherTabs } from "./accountChannel";
import { useAuthStore } from "./authStore";
import {
  clearCredentials,
  readCredentials,
  writeCredentials,
} from "./credentialVault";
import { hasTimedOut, sessionEndOf } from "./sessionLifetime";
import { stopWatchingSessionEnd, watchSessionEnd } from "./sessionTimer";

const REFRESH_LOCK = "gospelstudio-auth-refresh";
const EXPIRY_MARGIN_MS = 30_000;
const REFRESH_ATTEMPTS = 2;

export class SignedOutError extends UserFacingError {
  constructor() {
    super("You're signed out. Sign in again to continue.");
    this.name = "SignedOutError";
  }
}

export type SessionEndReason =
  "signed-out" | "timed-out" | "expired" | "account-deleted";

const END_MESSAGES: Partial<Record<SessionEndReason, string>> = {
  "timed-out":
    "Session timed out. Sign in again to keep syncing. Everything on this device is still here.",
  expired:
    "Your sign-in ended, so syncing stopped. Everything on this device is still here. Sign in again to keep syncing.",
};

interface CachedAccessToken {
  value: string;
  expiresAt: number;
}

let accessToken: CachedAccessToken | null = null;
let renewing: Promise<string> | null = null;

const rememberAccessToken = (tokens: SessionTokens): void => {
  accessToken = {
    value: tokens.accessToken,
    expiresAt: Date.parse(tokens.accessTokenExpiresAt),
  };
};

const showSignedIn = (account: Account): void => {
  if (!deepEqual(useAuthStore.getState().account, account))
    useAuthStore.setState({ status: "signedIn", account });
};

export const isSessionEnded = (error: unknown): boolean =>
  error instanceof SignedOutError ||
  (error instanceof ApiRequestError && error.status === 401);

const tellSessionEnded = (reason: SessionEndReason): void => {
  const message = END_MESSAGES[reason];
  if (message) useStore.getState().pushToast(message, "error");
};

const isSignedOut = (): boolean =>
  useAuthStore.getState().status === "signedOut";

/* Signed out on screen first, so a timer and a refused request that notice the end together only say so once. */
export const endLocalSession = async (
  reason: SessionEndReason,
): Promise<void> => {
  const wasSignedOut = isSignedOut();
  accessToken = null;
  stopWatchingSessionEnd();
  useAuthStore.setState({ status: "signedOut", account: null });
  await clearCredentials();
  announceToOtherTabs({
    type: "session-changed",
    timedOut: reason === "timed-out",
  });
  if (!wasSignedOut) tellSessionEnded(reason);
};

const followSessionEnd = (sessionEndsAt: number | undefined): void =>
  watchSessionEnd(sessionEndsAt, () => void endSessionIfTimedOut());

/** Signs this device out when its time is up, online or not. Answers whether it did. */
export const endSessionIfTimedOut = async (): Promise<boolean> => {
  const credentials = await readCredentials();
  if (credentials && hasTimedOut(credentials.sessionEndsAt)) {
    await endLocalSession("timed-out");
    return true;
  }
  followSessionEnd(credentials?.sessionEndsAt);
  return false;
};

export const restoreSession = async (): Promise<void> => {
  if (await endSessionIfTimedOut()) return;
  const credentials = await readCredentials();
  useAuthStore.setState(
    credentials
      ? { status: "signedIn", account: credentials.account }
      : { status: "signedOut", account: null },
  );
};

/* Another tab signed in, signed out or ran out of time, and this one follows. */
export const receiveSessionChange = async (
  timedOut: boolean,
): Promise<void> => {
  accessToken = null;
  if (timedOut && !isSignedOut()) tellSessionEnded("timed-out");
  await restoreSession();
};

const keepSession = async (
  { account, tokens }: AuthSession,
  knownEnd?: number,
): Promise<void> => {
  const sessionEndsAt = sessionEndOf(tokens) ?? knownEnd;
  await writeCredentials({
    refreshToken: tokens.refreshToken,
    account,
    sessionEndsAt,
  });
  rememberAccessToken(tokens);
  followSessionEnd(sessionEndsAt);
};

export const beginSession = async (session: AuthSession): Promise<void> => {
  await keepSession(session);
  useAuthStore.setState({ status: "signedIn", account: session.account });
  announceToOtherTabs({ type: "session-changed" });
};

export const rememberAccount = async (account: Account): Promise<void> => {
  const credentials = await readCredentials();
  if (!credentials) return;
  await writeCredentials({ ...credentials, account });
  showSignedIn(account);
  announceToOtherTabs({ type: "session-changed" });
};

/* The refresh token rotates on every use, so tabs take turns: each one re-reads the stored token inside the lock instead of racing with an old one. */
const renewAccessToken = (): Promise<string> =>
  withWebLock(REFRESH_LOCK, async () => {
    if (await endSessionIfTimedOut()) throw new SignedOutError();
    for (let attempt = 1; ; attempt += 1) {
      const credentials = await readCredentials();
      if (!credentials) throw new SignedOutError();
      try {
        const session = await refreshSession(credentials.refreshToken);
        await keepSession(session, credentials.sessionEndsAt);
        showSignedIn(session.account);
        return session.tokens.accessToken;
      } catch (error) {
        const rotatedElsewhere =
          error instanceof ApiRequestError &&
          error.code === API_ERROR_CODES.tokenRotated;
        if (rotatedElsewhere && attempt < REFRESH_ATTEMPTS) continue;
        if (isSessionEnded(error)) {
          if (!(await endSessionIfTimedOut())) await endLocalSession("expired");
          throw new SignedOutError();
        }
        throw error;
      }
    }
  });

export const accessTokenFor = (): Promise<string> => {
  if (accessToken && accessToken.expiresAt - Date.now() > EXPIRY_MARGIN_MS)
    return Promise.resolve(accessToken.value);
  renewing ??= renewAccessToken().finally(() => {
    renewing = null;
  });
  return renewing;
};

export const forgetAccessToken = (): void => {
  accessToken = null;
};

export const signOutOfSession = async (): Promise<void> => {
  const credentials = await readCredentials();
  await endLocalSession("signed-out");
  if (credentials) await endSession(credentials.refreshToken).catch(() => {});
};
