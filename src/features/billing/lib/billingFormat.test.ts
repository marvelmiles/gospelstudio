import { describe, expect, it } from "vitest";
import type { BillingOverview } from "@/contracts/billingContract";
import {
  daysLeft,
  daysLeftLabel,
  formatSize,
  formatStreamingTime,
  planStatusLine,
  planPriceLabel,
  trialDaysLeft,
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

  it("starts a new trial at 14 days even when this device's clock runs behind", () => {
    const trialEndsAt = new Date(NOW + 14 * 24 * HOUR).toISOString();
    const fiveMinutesBehind = NOW - HOUR / 12;
    expect(trialDaysLeft(trialEndsAt, NOW)).toBe(14);
    expect(trialDaysLeft(trialEndsAt, fiveMinutesBehind)).toBe(14);
    expect(trialDaysLeft(trialEndsAt, NOW + 24 * HOUR)).toBe(13);
    expect(
      planStatusLine(
        overviewOf({ plan: "church", source: "trial", trialEndsAt }),
        fiveMinutesBehind,
      ),
    ).toContain("14 days left");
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

  it("prices yearly plans at 10% off, rounded down to a whole dollar", () => {
    expect(planPriceLabel("church", "year")).toBe("$64/year");
    expect(planPriceLabel("churchPro", "year")).toBe("$162/year");
    expect(planPriceLabel("ministry", "year")).toBe("$529/year");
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
        },
      }),
      NOW,
    );
    expect(line).toMatch(
      /^Cancelled\. Ministry stays on until .+, then the account moves to Free\.$/,
    );
  });

  it("tells a yearly plan when it renews, at the rounded-down yearly price", () => {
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
        },
      }),
      NOW,
    );
    expect(line).toMatch(/^Renews on .+ at \$64\/year\.$/);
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
