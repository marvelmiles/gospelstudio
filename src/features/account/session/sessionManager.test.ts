import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { Account } from "@/contracts/accountContract";
import type { AuthSession } from "@/contracts/authContract";
import type { AccountMessage } from "./accountChannel";
import type { StoredCredentials } from "./credentialVault";

const mocks = vi.hoisted(() => ({
  stored: null as unknown,
  announced: [] as unknown[],
  toasts: [] as string[],
  refresh: vi.fn(),
}));

vi.mock("./credentialVault", () => ({
  readCredentials: async () => mocks.stored,
  writeCredentials: async (credentials: object) => {
    mocks.stored = { id: "current", ...credentials };
  },
  clearCredentials: async () => {
    mocks.stored = null;
  },
}));

vi.mock("./accountChannel", () => ({
  announceToOtherTabs: (message: AccountMessage) => {
    mocks.announced.push(message);
  },
}));

vi.mock("../api/authApi", () => ({
  refreshSession: mocks.refresh,
  endSession: async () => {},
}));

vi.mock("../../../lib/apiServer", () => ({ isAccountsAvailable: () => true }));

vi.mock("../../../lib/webLocks", () => ({
  withWebLock: <T>(_name: string, run: () => Promise<T>) => run(),
}));

vi.mock("../../../store/useStore", () => ({
  useStore: {
    getState: () => ({
      pushToast: (message: string) => mocks.toasts.push(message),
    }),
  },
}));

const SECOND_MS = 1000;
const HOUR_MS = 60 * 60 * SECOND_MS;
const SIX_HOURS_SECONDS = 6 * 60 * 60;
const TIMED_OUT = /^Session timed out\./;

const ACCOUNT: Account = {
  id: "665f1c2e9b3a4d0012ab34cd",
  email: "media@gracechapel.org",
  churchName: "Grace Chapel",
  logo: null,
  createdAt: "2026-10-02T14:03:11.000Z",
};

const sessionWith = (sessionExpiresInSeconds?: number): AuthSession => ({
  account: ACCOUNT,
  tokens: {
    accessToken: "access",
    accessTokenExpiresAt: new Date(Date.now() + 15 * 60_000).toISOString(),
    refreshToken: `${"a".repeat(24)}.${"b".repeat(43)}`,
    sessionExpiresInSeconds,
  },
});

/* Imported after the modules are reset, so it is the same class the session manager checks for. */
const refused = async () => {
  const { ApiRequestError } = await import("../../../lib/jsonApi");
  return new ApiRequestError("session_expired", "Your sign-in has ended.", 401);
};

const visibility = { listeners: new Set<() => void>() };
const comeBackIntoView = () => {
  for (const listener of [...visibility.listeners]) listener();
};

const load = async () => {
  vi.resetModules();
  const manager = await import("./sessionManager");
  const { useAuthStore } = await import("./authStore");
  return { ...manager, status: () => useAuthStore.getState().status };
};

beforeEach(() => {
  vi.useFakeTimers();
  vi.setSystemTime(new Date("2026-12-14T08:00:00Z"));
  mocks.stored = null;
  mocks.announced.length = 0;
  mocks.toasts.length = 0;
  mocks.refresh.mockReset();
  visibility.listeners.clear();
  vi.stubGlobal("window", globalThis);
  vi.stubGlobal("document", {
    visibilityState: "visible",
    addEventListener: (_type: string, listener: () => void) =>
      visibility.listeners.add(listener),
    removeEventListener: (_type: string, listener: () => void) =>
      visibility.listeners.delete(listener),
  });
});

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

describe("a session running out of time", () => {
  it("signs the device out at the end it was given, and says so once", async () => {
    const { beginSession, status } = await load();
    await beginSession(sessionWith(SIX_HOURS_SECONDS));

    await vi.advanceTimersByTimeAsync(6 * HOUR_MS - SECOND_MS);
    expect(status()).toBe("signedIn");
    expect(mocks.toasts).toEqual([]);

    await vi.advanceTimersByTimeAsync(SECOND_MS);
    expect(status()).toBe("signedOut");
    expect(mocks.stored).toBeNull();
    expect(mocks.toasts).toEqual([expect.stringMatching(TIMED_OUT)]);
    expect(mocks.announced[mocks.announced.length - 1]).toEqual({
      type: "session-changed",
      timedOut: true,
    });
  });

  it("is noticed when the computer wakes up, without waiting for the timer", async () => {
    const { beginSession, status } = await load();
    await beginSession(sessionWith(SIX_HOURS_SECONDS));

    vi.setSystemTime(new Date("2026-12-14T20:00:00Z"));
    comeBackIntoView();
    await vi.advanceTimersByTimeAsync(0);
    expect(status()).toBe("signedOut");
    expect(mocks.toasts).toEqual([expect.stringMatching(TIMED_OUT)]);
  });

  it("is noticed when the app opens again later", async () => {
    const { restoreSession, status } = await load();
    const credentials: StoredCredentials = {
      id: "current",
      refreshToken: sessionWith().tokens.refreshToken,
      account: ACCOUNT,
      sessionEndsAt: Date.now() - SECOND_MS,
    };
    mocks.stored = credentials;
    await restoreSession();
    expect(status()).toBe("signedOut");
    expect(mocks.toasts).toEqual([expect.stringMatching(TIMED_OUT)]);
  });

  it("keeps the same end when the sign-in is renewed", async () => {
    const { beginSession, accessTokenFor, forgetAccessToken, status } =
      await load();
    await beginSession(sessionWith(SIX_HOURS_SECONDS));
    await vi.advanceTimersByTimeAsync(5 * HOUR_MS);
    mocks.refresh.mockResolvedValue(sessionWith(60 * 60));
    forgetAccessToken();
    await accessTokenFor();

    await vi.advanceTimersByTimeAsync(HOUR_MS - SECOND_MS);
    expect(status()).toBe("signedIn");
    await vi.advanceTimersByTimeAsync(SECOND_MS);
    expect(status()).toBe("signedOut");
  });

  it("tells the person in the other tabs too", async () => {
    const { beginSession, receiveSessionChange, status } = await load();
    await beginSession(sessionWith(SIX_HOURS_SECONDS));
    mocks.stored = null;
    await receiveSessionChange(true);
    expect(status()).toBe("signedOut");
    expect(mocks.toasts).toEqual([expect.stringMatching(TIMED_OUT)]);
  });
});

describe("a session ended for another reason", () => {
  it("does not call it a timeout", async () => {
    const { beginSession, accessTokenFor, forgetAccessToken, status } =
      await load();
    await beginSession(sessionWith(SIX_HOURS_SECONDS));
    mocks.refresh.mockRejectedValue(await refused());
    forgetAccessToken();
    await expect(accessTokenFor()).rejects.toThrow("You're signed out");
    expect(status()).toBe("signedOut");
    expect(mocks.toasts).toEqual([
      expect.stringMatching(/^Your sign-in ended/),
    ]);
  });

  it("stays quiet after signing out, even past the old end", async () => {
    const { beginSession, signOutOfSession } = await load();
    await beginSession(sessionWith(SIX_HOURS_SECONDS));
    await signOutOfSession();
    await vi.advanceTimersByTimeAsync(7 * HOUR_MS);
    expect(mocks.toasts).toEqual([]);
  });

  it("stays signed in when the API gives no end", async () => {
    const { beginSession, status } = await load();
    await beginSession(sessionWith());
    await vi.advanceTimersByTimeAsync(48 * HOUR_MS);
    expect(status()).toBe("signedIn");
  });
});
