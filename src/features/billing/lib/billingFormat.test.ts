import { describe, expect, it } from "vitest";
import type { BillingOverview } from "@/contracts/billingContract";
import {
  daysLeft,
  daysLeftLabel,
  formatSize,
  formatStreamingTime,
  planStatusLine,
  planNairaOf,
  nairaLabel,
  nextPriceLine,
} from "./billingFormat";
import { allowedLiveQuality } from "../../liveStream/lib/liveQuality";

const NOW = Date.parse("2026-12-08T12:00:00Z");
const HOUR = 60 * 60 * 1000;

const overviewOf = (change: Partial<BillingOverview>): BillingOverview => ({
  plan: "free",
  source: "free",
  trialEndsAt: null,
  subscription: null,
  limits: {
    hoursPerMonth: 6,
    platformsAtOnce: 1,
    liveOutputsAtOnce: 1,
    devicesAtOnce: 1,
    quality: "hd",
    storageBytes: 1,
    maxFileBytes: 1,
    signedInDevices: 3,
  },
  streamingMeter: { kind: "plan" },
  card: null,
  paymentsAvailable: true,
  testPricesAvailable: false,
  termsVersion: "2026-12-08",
  termsAcceptedVersion: null,
  ...change,
});

describe("trial days", () => {
  it("counts a part day as a whole day, like the API's emails", () => {
    expect(daysLeft(new Date(NOW + 1 * HOUR).toISOString(), NOW)).toBe(1);
    expect(daysLeft(new Date(NOW + 13.5 * 24 * HOUR).toISOString(), NOW)).toBe(
      14,
    );
  });

  it("never goes below zero", () => {
    expect(daysLeft(new Date(NOW - HOUR).toISOString(), NOW)).toBe(0);
    expect(daysLeftLabel(0)).toBe("Ends today");
    expect(daysLeftLabel(1)).toBe("1 day left");
    expect(daysLeftLabel(5)).toBe("5 days left");
  });
});

describe("formatting", () => {
  it("shows streaming time in hours and minutes", () => {
    expect(formatStreamingTime(0)).toBe("0 min");
    expect(formatStreamingTime(59)).toBe("0 min");
    expect(formatStreamingTime(45 * 60)).toBe("45 min");
    expect(formatStreamingTime(3 * 3600)).toBe("3 h");
    expect(formatStreamingTime(3 * 3600 + 5 * 60)).toBe("3 h 5 min");
  });

  it("shows sizes the way plans state them", () => {
    expect(formatSize(25 * 1024 ** 3)).toBe("25 GB");
    expect(formatSize(1.5 * 1024 ** 3)).toBe("1.5 GB");
    expect(formatSize(500 * 1024 ** 2)).toBe("500 MB");
    expect(formatSize(0)).toBe("0 MB");
  });

  it("prices yearly plans below twelve monthly payments", () => {
    const rate = {
      currency: "NGN" as const,
      nairaPerDollar: 1500,
      month: "2026-12",
    };
    expect(planNairaOf("church", "month", rate)).toBe(9000);
    expect(planNairaOf("church", "year", rate)).toBe(96_000);
    expect(planNairaOf("test", "month", rate)).toBe(100);
    expect(planNairaOf("test", "year", rate)).toBe(100);
    expect(planNairaOf("church", "year", rate)).toBeLessThan(
      planNairaOf("church", "month", rate) * 12,
    );
  });
});

describe("planStatusLine", () => {
  it("tells a trial how long is left and what happens after", () => {
    const line = planStatusLine(
      overviewOf({
        plan: "church",
        source: "trial",
        trialEndsAt: new Date(NOW + 3 * 24 * HOUR).toISOString(),
      }),
      NOW,
    );
    expect(line).toContain("3 days left");
    expect(line).toContain("moves to Free");
  });

  it("tells a cancelled plan when it moves to Free", () => {
    const line = planStatusLine(
      overviewOf({
        plan: "church",
        source: "subscription",
        subscription: {
          plan: "church",
          interval: "month",
          status: "active",
          currentPeriodEnd: "2027-01-08T00:00:00.000Z",
          cancelAtPeriodEnd: true,
          priceKobo: null,
          nextPrice: null,
        },
      }),
      NOW,
    );
    expect(line).toMatch(/^Cancelled\./);
    expect(line).toContain("moves to Free");
  });

  it("tells a cancelled plan when it ends and that Free follows", () => {
    const line = planStatusLine(
      overviewOf({
        plan: "ministry",
        source: "subscription",
        subscription: {
          plan: "ministry",
          interval: "month",
          status: "active",
          currentPeriodEnd: "2027-01-08T00:00:00.000Z",
          cancelAtPeriodEnd: true,
          priceKobo: null,
          nextPrice: null,
        },
      }),
      NOW,
    );
    expect(line).toMatch(
      /^Cancelled\. Ministry stays on until .+, then the account moves to Free\.$/,
    );
  });

  it("tells a yearly plan when it renews, at its own naira price", () => {
    const line = planStatusLine(
      overviewOf({
        plan: "church",
        source: "subscription",
        subscription: {
          plan: "church",
          interval: "year",
          status: "active",
          currentPeriodEnd: "2027-12-08T00:00:00.000Z",
          cancelAtPeriodEnd: false,
          priceKobo: 9_600_000,
          nextPrice: null,
        },
      }),
      NOW,
    );
    expect(line).toMatch(/^Renews on .+ at \u20a696,000\/year\.$/);
  });

  it("shows an announced price rise until the plan is cancelled", () => {
    const subscription = {
      plan: "church" as const,
      interval: "month" as const,
      status: "active" as const,
      currentPeriodEnd: "2027-01-08T00:00:00.000Z",
      cancelAtPeriodEnd: false,
      priceKobo: 900_000,
      nextPrice: { amountKobo: 1_055_100, from: "2027-01-08T00:00:00.000Z" },
    };
    expect(nextPriceLine(subscription)).toMatch(
      /^New price from .+: \u20a610,551\/month\.$/,
    );
    expect(
      nextPriceLine({ ...subscription, cancelAtPeriodEnd: true }),
    ).toBeNull();
    expect(nextPriceLine({ ...subscription, nextPrice: null })).toBeNull();
  });
});

describe("allowedLiveQuality", () => {
  it("holds 1080p back only when the plan stops at 720p", () => {
    expect(allowedLiveQuality("fullHd", "hd")).toBe("hd");
    expect(allowedLiveQuality("fullHd", "fullHd")).toBe("fullHd");
    expect(allowedLiveQuality("fullHd", null)).toBe("fullHd");
    expect(allowedLiveQuality("dataSaver", "hd")).toBe("dataSaver");
  });
});

describe("naira prices", () => {
  it("round up to whole naira at the pricing rate", () => {
    const rate = {
      currency: "NGN" as const,
      nairaPerDollar: 1583.52,
      month: "2026-12",
    };
    expect(nairaLabel(600, rate)).toBe("\u20a69,502");
    expect(nairaLabel(52_900, rate)).toBe("\u20a6837,683");
  });
});
