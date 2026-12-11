import { z } from "zod";

/* Plans, prices and limits. The API enforces these, the app shows them, and the relay server receives them inside a streaming pass. Prices are kept in US cents and only ever shown and charged in naira, at the month's pricing rate: see nairaPriceOf. */

export const BILLING_PATH = "/v1/billing";
export const BILLING_CHECKOUT_PATH = "/v1/billing/checkout";
export const BILLING_CANCEL_PATH = "/v1/billing/cancel";
export const BILLING_INVOICES_PATH = "/v1/billing/invoices";
/* One invoice as a PDF to download. */
export const BILLING_INVOICE_PDF_PATH = "/v1/billing/invoices/:invoiceId/pdf";
export const billingInvoicePdfPath = (invoiceId: string): string =>
  BILLING_INVOICE_PDF_PATH.replace(":invoiceId", encodeURIComponent(invoiceId));
export const BILLING_EXTRA_TIME_CHECKOUT_PATH =
  "/v1/billing/extra-time/checkout";
export const BILLING_STREAMING_METER_PATH = "/v1/billing/streaming-meter";
/* Asks the API to check recent payments with Paystack now, such as after returning from checkout. */
export const BILLING_SYNC_PATH = "/v1/billing/sync";
export const BILLING_WEBHOOK_PATH = "/v1/billing/webhooks";
/* This month's naira rate, for anyone: the Pricing page shows naira prices before sign-in. */
export const BILLING_RATE_PATH = "/v1/billing/rate";
export const USAGE_PATH = "/v1/usage";

/* Where checkout sends people back to, and the query it adds. */
export const BILLING_APP_PATH = "/account/billing";
export const CHECKOUT_RESULT_PARAM = "checkout";
export const CHECKOUT_RESULTS = ["success", "cancelled"] as const;
export type CheckoutResult = (typeof CHECKOUT_RESULTS)[number];

export const billingReturnLink = (
  appOrigin: string,
  result: CheckoutResult,
): string =>
  `${appOrigin}${BILLING_APP_PATH}?${CHECKOUT_RESULT_PARAM}=${result}`;

/* Changing the billing terms means raising this, so the app asks people to agree again before the next checkout. */
export const BILLING_TERMS_VERSION = "2026-12-11";
export const TERMS_APP_PATH = "/terms";
export const BILLING_TERMS_SECTION = "billing";
export const PRICING_APP_PATH = "/pricing";

export const TRIAL_DAYS = 14;
/* Emails go out when this many days of the trial are left. */
export const TRIAL_REMINDER_DAYS = [7, 3, 1] as const;
/* A cancelled plan's owner is emailed when this many days are left before the account moves to Free. */
export const PLAN_END_REMINDER_DAYS = [3, 1] as const;

const GIGABYTE = 1024 * 1024 * 1024;

/* Paying yearly costs this much less than twelve months. */
export const YEARLY_DISCOUNT_PERCENT = 10;

/* Twelve months of the monthly price, less the yearly discount, rounded down to a whole dollar: $64.80 becomes $64. In cents. */
export const yearlyPriceOf = (monthlyCents: number): number =>
  Math.floor(
    (monthlyCents * 12 * (100 - YEARLY_DISCOUNT_PERCENT)) / 100 / 100,
  ) * 100;
const MEGABYTE = 1024 * 1024;
export const SECONDS_PER_HOUR = 3600;

/* "test" is the 100 naira test plan: see TEST PRICES below. */
export const PLAN_IDS = [
  "free",
  "church",
  "churchPro",
  "ministry",
  "test",
] as const;
export const planIdSchema = z.enum(PLAN_IDS);
export type PlanId = z.infer<typeof planIdSchema>;

export const PAID_PLAN_IDS = [
  "church",
  "churchPro",
  "ministry",
  "test",
] as const;
export const paidPlanIdSchema = z.enum(PAID_PLAN_IDS);
export type PaidPlanId = z.infer<typeof paidPlanIdSchema>;

export const TRIAL_PLAN: PaidPlanId = "church";

/* TEST PRICES: a plan and extra time at TEST_PRICE_NAIRA (100 naira), for checking real payments end to end. The API only offers them when BILLING_TEST_PRICES=true. To remove them, delete "test" from PLAN_IDS and PAID_PLAN_IDS, its PLANS entry, this block, TEST_PRICE_NAIRA, and the testPrice and testPricesAvailable fields. */
export const TEST_PLAN_ID = "test" satisfies PaidPlanId;
export const TEST_PRICE_CENTS = 100;
export const isTestPlan = (plan: PlanId): boolean => plan === TEST_PLAN_ID;

export const BILLING_INTERVALS = ["month", "year"] as const;
export const billingIntervalSchema = z.enum(BILLING_INTERVALS);
export type BillingInterval = z.infer<typeof billingIntervalSchema>;

const MONTHS_IN: Record<BillingInterval, number> = { month: 1, year: 12 };

const daysInMonth = (year: number, monthIndex: number): number =>
  new Date(Date.UTC(year, monthIndex + 1, 0)).getUTCDate();

/* A billing period runs to the same day of the next month or year: February 24 renews on March 24, and January 1, 2026 on January 1, 2027. When that month is shorter, it is the month's last day instead: January 31 renews on February 28 (29 in a leap year), and a yearly plan started on February 29 renews on February 28. anchorDay keeps a plan's own day after a short month, so January 31 goes to February 28 and then March 31. A negative count steps back. Dates are in UTC, like the payment provider's. */
export const addBillingIntervals = (
  from: Date,
  interval: BillingInterval,
  count = 1,
  anchorDay = from.getUTCDate(),
): Date => {
  const monthIndex =
    from.getUTCFullYear() * 12 +
    from.getUTCMonth() +
    MONTHS_IN[interval] * count;
  const year = Math.floor(monthIndex / 12);
  const month = monthIndex - year * 12;
  return new Date(
    Date.UTC(
      year,
      month,
      Math.min(anchorDay, daysInMonth(year, month)),
      from.getUTCHours(),
      from.getUTCMinutes(),
      from.getUTCSeconds(),
      from.getUTCMilliseconds(),
    ),
  );
};

/* The relay server copies the stream without re-encoding, so quality is the picture the studio sends: "hd" is up to 720p, "fullHd" up to 1080p. */
export const STREAM_QUALITIES = ["hd", "fullHd"] as const;
export const streamQualitySchema = z.enum(STREAM_QUALITIES);
export type StreamQuality = z.infer<typeof streamQualitySchema>;

export const STREAM_QUALITY_LABELS: Record<StreamQuality, string> = {
  hd: "Up to 720p",
  fullHd: "Up to 1080p",
};

export const qualityAllows = (
  allowed: StreamQuality,
  wanted: StreamQuality,
): boolean => allowed === "fullHd" || wanted === "hd";

export interface StreamingLimits {
  hoursPerMonth: number;
  /* Different platforms across every device of the account at the same moment. */
  platformsAtOnce: number;
  /* Every platform each device sends to, added up, at the same moment. */
  liveOutputsAtOnce: number;
  /* Devices streaming at the same moment; null means any signed-in device. */
  devicesAtOnce: number | null;
  quality: StreamQuality;
  /* Free streams use spare relay capacity and can be asked to wait on a busy Sunday. */
  reservedCapacity: boolean;
}

export interface PlanLimits {
  streaming: StreamingLimits;
  storageBytes: number;
  maxFileBytes: number;
  signedInDevices: number;
}

export interface Plan {
  id: PlanId;
  name: string;
  tagline: string;
  prices: Record<BillingInterval, number>;
  limits: PlanLimits;
}

export const PLANS: Record<PlanId, Plan> = {
  free: {
    id: "free",
    name: "Free",
    tagline: "For trying GospelStudio and small gatherings.",
    prices: { month: 0, year: 0 },
    limits: {
      streaming: {
        hoursPerMonth: 6,
        platformsAtOnce: 1,
        liveOutputsAtOnce: 1,
        devicesAtOnce: 1,
        quality: "hd",
        reservedCapacity: false,
      },
      storageBytes: 2 * GIGABYTE,
      maxFileBytes: 500 * MEGABYTE,
      signedInDevices: 3,
    },
  },
  church: {
    id: "church",
    name: "Church",
    tagline: "For a church streaming its weekly services.",
    prices: { month: 600, year: yearlyPriceOf(600) },
    limits: {
      streaming: {
        hoursPerMonth: 30,
        platformsAtOnce: 3,
        liveOutputsAtOnce: 4,
        devicesAtOnce: null,
        quality: "fullHd",
        reservedCapacity: true,
      },
      storageBytes: 25 * GIGABYTE,
      maxFileBytes: 2 * GIGABYTE,
      signedInDevices: 6,
    },
  },
  churchPro: {
    id: "churchPro",
    name: "Church Pro",
    tagline: "For busy churches with several services and campuses.",
    prices: { month: 1500, year: yearlyPriceOf(1500) },
    limits: {
      streaming: {
        hoursPerMonth: 100,
        platformsAtOnce: 5,
        liveOutputsAtOnce: 10,
        devicesAtOnce: null,
        quality: "fullHd",
        reservedCapacity: true,
      },
      storageBytes: 75 * GIGABYTE,
      maxFileBytes: 5 * GIGABYTE,
      signedInDevices: 15,
    },
  },
  ministry: {
    id: "ministry",
    name: "Ministry",
    tagline: "For ministries that stream most days, with a high cap.",
    prices: { month: 4900, year: yearlyPriceOf(4900) },
    limits: {
      streaming: {
        hoursPerMonth: 300,
        platformsAtOnce: 10,
        liveOutputsAtOnce: 50,
        devicesAtOnce: null,
        quality: "fullHd",
        reservedCapacity: true,
      },
      storageBytes: 200 * GIGABYTE,
      maxFileBytes: 10 * GIGABYTE,
      signedInDevices: 40,
    },
  },
  /* TEST PRICES: the Church plan's limits at a token price, so a real payment can be tried cheaply. */
  test: {
    id: "test",
    name: "Test",
    tagline: "Church plan limits at a token price, for testing payments only.",
    prices: { month: TEST_PRICE_CENTS, year: TEST_PRICE_CENTS },
    limits: {
      streaming: {
        hoursPerMonth: 30,
        platformsAtOnce: 3,
        liveOutputsAtOnce: 4,
        devicesAtOnce: null,
        quality: "fullHd",
        reservedCapacity: true,
      },
      storageBytes: 25 * GIGABYTE,
      maxFileBytes: 2 * GIGABYTE,
      signedInDevices: 6,
    },
  },
};

export const PLAN_LIST = PLAN_IDS.map((id) => PLANS[id]);
/* The plans offered to everyone: every plan but the test one. */
export const PUBLIC_PLAN_LIST = PLAN_LIST.filter(
  (plan) => !isTestPlan(plan.id),
);

/* Pay as you go: extra streaming time anyone can buy, priced per output-hour (hours x live outputs at once). */
export const EXTRA_TIME = {
  centsPerOutputHour: { hd: 10, fullHd: 15 } as Record<StreamQuality, number>,
  minimumCents: 200,
  minHours: 1,
  maxHours: 100,
  maxOutputs: 10,
  validDays: 365,
} as const;

export interface ExtraTimeChoice {
  hours: number;
  liveOutputsAtOnce: number;
  platformsAtOnce: number;
  quality: StreamQuality;
}

export const extraTimePriceCents = ({
  hours,
  liveOutputsAtOnce,
  quality,
}: Pick<ExtraTimeChoice, "hours" | "liveOutputsAtOnce" | "quality">): number =>
  hours * liveOutputsAtOnce * EXTRA_TIME.centsPerOutputHour[quality];

/* The choice on its own, without the smallest-purchase rule, which a test-price purchase skips. */
export const extraTimeChoiceFieldsSchema = z
  .object({
    hours: z.coerce
      .number()
      .int("Choose whole hours.")
      .min(EXTRA_TIME.minHours, `Buy at least ${EXTRA_TIME.minHours} hour.`)
      .max(
        EXTRA_TIME.maxHours,
        `Buy at most ${EXTRA_TIME.maxHours} hours at a time.`,
      ),
    liveOutputsAtOnce: z.coerce
      .number()
      .int()
      .min(1, "Choose at least 1 live output.")
      .max(
        EXTRA_TIME.maxOutputs,
        `Choose at most ${EXTRA_TIME.maxOutputs} live outputs.`,
      ),
    platformsAtOnce: z.coerce.number().int().min(1),
    quality: streamQualitySchema,
  })
  .refine((choice) => choice.platformsAtOnce <= choice.liveOutputsAtOnce, {
    path: ["platformsAtOnce"],
    message: "Different platforms can't be more than live outputs.",
  });

const MINIMUM_MESSAGE =
  "This is below the smallest purchase. Add hours or outputs.";

export const extraTimeChoiceSchema = extraTimeChoiceFieldsSchema.refine(
  (choice) => extraTimePriceCents(choice) >= EXTRA_TIME.minimumCents,
  { path: ["hours"], message: MINIMUM_MESSAGE },
);

export const formatUsd = (cents: number): string =>
  `$${(cents / 100).toFixed(cents % 100 === 0 ? 0 : 2)}`;

/* Customers see and pay naira only. Each naira price is the US cent price at the month's pricing rate (the market rate plus a margin), set once for each calendar month (UTC) and raised early if the naira falls sharply. */
export const CHARGE_CURRENCY = "NGN";

/* A subscriber's price stays as it is until a rise is announced by email at least this many days before the renewal it applies to. */
export const PRICE_NOTICE_DAYS: Record<BillingInterval, number> = {
  month: 7,
  year: 30,
};

export const exchangeRateSchema = z.object({
  currency: z.literal(CHARGE_CURRENCY),
  nairaPerDollar: z.number().positive(),
  /* "2026-12": the month the rate is used for. */
  month: z.string(),
});

export type ExchangeRate = z.infer<typeof exchangeRateSchema>;

/* Null when this server takes no payments or has no rate yet. */
export const exchangeRateResponseSchema = exchangeRateSchema.nullable();

/* Rounded up to whole naira: 600 cents at 1,583.52 is 9,501.12, charged as 9,502. */
export const nairaPriceOf = (
  usdCents: number,
  nairaPerDollar: number,
): number => Math.ceil(Math.round(usdCents * nairaPerDollar) / 100 - 1e-9);

/* TEST PRICES: the test plan, monthly or yearly, and test extra time cost this much, whatever the rate. */
export const TEST_PRICE_NAIRA = 100;

/* A plan's price in whole naira at a pricing rate. */
export const planNairaPriceOf = (
  plan: PaidPlanId,
  interval: BillingInterval,
  nairaPerDollar: number,
): number =>
  isTestPlan(plan)
    ? TEST_PRICE_NAIRA
    : nairaPriceOf(PLANS[plan].prices[interval], nairaPerDollar);

/* Extra time in whole naira: the naira price of one output-hour times the output-hours, never below the smallest purchase. Pricing each output-hour first keeps "10 output-hours at N" adding up on screen. */
export const extraTimeNairaOf = (
  choice: Pick<ExtraTimeChoice, "hours" | "liveOutputsAtOnce" | "quality">,
  nairaPerDollar: number,
): number =>
  Math.max(
    nairaPriceOf(EXTRA_TIME.minimumCents, nairaPerDollar),
    nairaPriceOf(
      EXTRA_TIME.centsPerOutputHour[choice.quality],
      nairaPerDollar,
    ) *
      choice.hours *
      choice.liveOutputsAtOnce,
  );

const NAIRA_SIGN = "₦";

export const formatNaira = (naira: number): string =>
  `${NAIRA_SIGN}${naira.toLocaleString("en-US", {
    minimumFractionDigits: Number.isInteger(naira) ? 0 : 2,
    maximumFractionDigits: 2,
  })}`;

/* An amount in the currency's smallest unit (kobo or cents), such as an invoice's. */
export const formatMoney = (minorUnits: number, currency: string): string =>
  currency.toUpperCase() === CHARGE_CURRENCY
    ? formatNaira(minorUnits / 100)
    : formatUsd(minorUnits);

/* Effective limits: what the plan allows. */
export const effectiveLimitsSchema = z.object({
  hoursPerMonth: z.number().int().min(0),
  platformsAtOnce: z.number().int().min(0),
  liveOutputsAtOnce: z.number().int().min(0),
  devicesAtOnce: z.number().int().min(1).nullable(),
  quality: streamQualitySchema,
  storageBytes: z.number().int().min(0),
  maxFileBytes: z.number().int().min(0),
  signedInDevices: z.number().int().min(1),
});

export type EffectiveLimits = z.infer<typeof effectiveLimitsSchema>;

const PLAN_SOURCES = ["free", "trial", "subscription"] as const;

const SUBSCRIPTION_STATUSES = [
  "active",
  "trialing",
  "past_due",
  "unpaid",
  "paused",
  "canceled",
] as const;
export const subscriptionStatusSchema = z.enum(SUBSCRIPTION_STATUSES);
export type SubscriptionStatus = z.infer<typeof subscriptionStatusSchema>;

export const subscriptionViewSchema = z.object({
  plan: paidPlanIdSchema,
  interval: billingIntervalSchema,
  status: subscriptionStatusSchema,
  currentPeriodEnd: z.string().nullable(),
  cancelAtPeriodEnd: z.boolean(),
  /* What each renewal is charged, in kobo; null for a plan paid before prices were kept per plan. */
  priceKobo: z.number().int().nullable().default(null),
  /* An announced price rise and the renewal date it applies from. */
  nextPrice: z
    .object({ amountKobo: z.number().int(), from: z.string() })
    .nullable()
    .default(null),
});

export type SubscriptionView = z.infer<typeof subscriptionViewSchema>;

/* The card plans renew on: the one used for the latest plan payment. */
export const savedCardSchema = z.object({
  brand: z.string(),
  last4: z.string(),
});

export type SavedCardView = z.infer<typeof savedCardSchema>;

export interface PlanChoiceOf {
  plan: PaidPlanId;
  interval: BillingInterval;
}

/* Paid plans from smallest to biggest. */
const PLAN_RANK: Record<PaidPlanId, number> = {
  test: 0,
  church: 1,
  churchPro: 2,
  ministry: 3,
};

const INTERVAL_RANK: Record<BillingInterval, number> = { month: 0, year: 1 };

/* While a plan is live it can only be switched upward: a bigger plan, monthly to yearly, or both, and never down in either. The new plan is charged in full at once and starts straight away; the old one ends then with no refund, credit or carried-over usage. To move down, the plan is cancelled, runs to the end of its paid period, and the smaller plan is bought after that. */
export const isPlanUpgrade = (
  current: PlanChoiceOf,
  target: PlanChoiceOf,
): boolean => {
  const planStep = PLAN_RANK[target.plan] - PLAN_RANK[current.plan];
  const intervalStep =
    INTERVAL_RANK[target.interval] - INTERVAL_RANK[current.interval];
  return planStep >= 0 && intervalStep >= 0 && planStep + intervalStep > 0;
};

export const streamingMeterSchema = z.discriminatedUnion("kind", [
  z.object({ kind: z.literal("plan") }),
  z.object({
    kind: z.literal("extra"),
    packId: z.string().regex(/^[a-f0-9]{24}$/),
  }),
]);

export type StreamingMeter = z.infer<typeof streamingMeterSchema>;

export const billingOverviewSchema = z.object({
  plan: planIdSchema,
  source: z.enum(PLAN_SOURCES),
  trialEndsAt: z.string().nullable(),
  subscription: subscriptionViewSchema.nullable(),
  limits: effectiveLimitsSchema,
  streamingMeter: streamingMeterSchema,
  card: savedCardSchema.nullable().default(null),
  /* False when this server has no payment provider set up, so checkout is off. */
  paymentsAvailable: z.boolean(),
  /* TEST PRICES: true when this server offers the test plan and extra time at 100 naira. */
  testPricesAvailable: z.boolean().default(false),
  termsVersion: z.string(),
  termsAcceptedVersion: z.string().nullable(),
});

export type BillingOverview = z.infer<typeof billingOverviewSchema>;

const acceptTermsSchema = z.literal(true, {
  errorMap: () => ({
    message: "Tick the box to agree to the billing and pricing terms.",
  }),
});

export const checkoutItemSchema = z.discriminatedUnion("kind", [
  z.object({
    kind: z.literal("plan"),
    plan: paidPlanIdSchema,
    interval: billingIntervalSchema,
  }),
]);

export type CheckoutItem = z.infer<typeof checkoutItemSchema>;

export const checkoutRequestSchema = z.object({
  item: checkoutItemSchema,
  acceptTerms: acceptTermsSchema,
});

export const extraTimeCheckoutRequestSchema = z
  .object({
    choice: extraTimeChoiceFieldsSchema,
    acceptTerms: acceptTermsSchema,
    /* TEST PRICES: pay 100 naira for this choice. Refused unless the server offers test prices. */
    testPrice: z.boolean().optional(),
  })
  .superRefine((request, context) => {
    if (
      !request.testPrice &&
      extraTimePriceCents(request.choice) < EXTRA_TIME.minimumCents
    )
      context.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["choice", "hours"],
        message: MINIMUM_MESSAGE,
      });
  });

export const checkoutStartedSchema = z.object({
  url: z.string().url(),
});

export type CheckoutStarted = z.infer<typeof checkoutStartedSchema>;

export const CANCEL_CONFIRMATION = "cancel";

export const cancelRequestSchema = z.object({
  confirm: z.literal(CANCEL_CONFIRMATION, {
    errorMap: () => ({ message: "Confirm that you want to cancel." }),
  }),
  reason: z.string().trim().max(255).optional(),
});

const INVOICE_KINDS = ["plan", "extraTime"] as const;
const INVOICE_STATUSES = ["paid", "failed", "refunded"] as const;

export const invoiceSchema = z.object({
  id: z.string(),
  kind: z.enum(INVOICE_KINDS),
  description: z.string(),
  /* In the currency's smallest unit: kobo for NGN, cents for USD. */
  amountCents: z.number().int(),
  currency: z.string(),
  status: z.enum(INVOICE_STATUSES),
  periodStart: z.string().nullable(),
  periodEnd: z.string().nullable(),
  createdAt: z.string(),
});

export type Invoice = z.infer<typeof invoiceSchema>;
export type InvoiceKind = Invoice["kind"];
export type InvoiceStatus = Invoice["status"];

export const invoicesSchema = z.array(invoiceSchema);

const PACK_STATUSES = ["active", "usedUp", "expired"] as const;

export const extraTimePackSchema = z.object({
  id: z.string(),
  status: z.enum(PACK_STATUSES),
  hours: z.number().int(),
  liveOutputsAtOnce: z.number().int(),
  platformsAtOnce: z.number().int(),
  quality: streamQualitySchema,
  priceCents: z.number().int(),
  usedSeconds: z.number().int().min(0),
  remainingSeconds: z.number().int().min(0),
  paidAt: z.string(),
  expiresAt: z.string(),
});

export type ExtraTimePack = z.infer<typeof extraTimePackSchema>;

export const deviceUsageSchema = z.object({
  deviceId: z.string(),
  deviceName: z.string(),
  seconds: z.number().int().min(0).optional(),
  bytes: z.number().int().min(0).optional(),
});

export type DeviceUsage = z.infer<typeof deviceUsageSchema>;

export const liveNowSchema = z.object({
  devices: z.number().int().min(0),
  liveOutputs: z.number().int().min(0),
  platforms: z.number().int().min(0),
});

export const usageReportSchema = z.object({
  period: z.object({ start: z.string(), end: z.string() }),
  plan: z.object({
    usedSeconds: z.number().int().min(0),
    allowanceSeconds: z.number().int().min(0),
    byDevice: z.array(deviceUsageSchema),
  }),
  extraTime: z.object({
    remainingSeconds: z.number().int().min(0),
    packs: z.array(extraTimePackSchema),
    byDevice: z.array(deviceUsageSchema),
  }),
  storage: z.object({
    usedBytes: z.number().int().min(0),
    quotaBytes: z.number().int().min(0),
    byDevice: z.array(deviceUsageSchema),
  }),
  devices: z.object({
    signedIn: z.number().int().min(0),
    allowed: z.number().int().min(1),
  }),
  liveNow: liveNowSchema,
  streamingMeter: streamingMeterSchema,
});

export type UsageReport = z.infer<typeof usageReportSchema>;

/* The calendar month (UTC) that monthly streaming hours count toward. */
export const usagePeriodOf = (now: Date): { start: Date; end: Date } => {
  const start = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1));
  const end = new Date(
    Date.UTC(now.getUTCFullYear(), now.getUTCMonth() + 1, 1),
  );
  return { start, end };
};

export const usagePeriodKey = (now: Date): string =>
  `${now.getUTCFullYear()}-${String(now.getUTCMonth() + 1).padStart(2, "0")}`;
