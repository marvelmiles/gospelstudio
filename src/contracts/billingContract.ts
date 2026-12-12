import { z } from "zod";

/* Plans, prices and limits. The API enforces these, the app shows them, and the relay server receives them inside a streaming pass. Prices are US cents, charged in US dollars through Bachs. */

export const BILLING_PATH = "/v1/billing";
export const BILLING_CHECKOUT_PATH = "/v1/billing/checkout";
export const BILLING_CANCEL_PATH = "/v1/billing/cancel";
export const BILLING_INVOICES_PATH = "/v1/billing/invoices";
/* One invoice as a PDF to download. */
export const BILLING_INVOICE_PDF_PATH = "/v1/billing/invoices/:invoiceId/pdf";
export const billingInvoicePdfPath = (invoiceId: string): string =>
  BILLING_INVOICE_PDF_PATH.replace(":invoiceId", encodeURIComponent(invoiceId));
/* A link to the Bachs customer portal, for saved cards and receipts. */
export const BILLING_PORTAL_PATH = "/v1/billing/portal";
export const BILLING_EXTRA_TIME_CHECKOUT_PATH =
  "/v1/billing/extra-time/checkout";
export const BILLING_STREAMING_METER_PATH = "/v1/billing/streaming-meter";
/* Asks the API to check recent payments and subscriptions with Bachs now, such as when Billing opens. */
export const BILLING_SYNC_PATH = "/v1/billing/sync";
/* Where one payment has got to, asked for by the Billing page after checkout until the account has what was bought. */
export const BILLING_PAYMENT_PATH = "/v1/billing/payments/:reference";
export const billingPaymentPath = (reference: string): string =>
  BILLING_PAYMENT_PATH.replace(":reference", encodeURIComponent(reference));
export const BILLING_WEBHOOK_PATH = "/v1/billing/webhooks";
export const USAGE_PATH = "/v1/usage";

/* Where checkout sends people back to, and the query it adds. */
export const BILLING_APP_PATH = "/account/billing";
export const CHECKOUT_RESULT_PARAM = "checkout";
/* The payment's reference, so the Billing page can follow that payment until it is applied. */
export const CHECKOUT_PAYMENT_PARAM = "payment";
export const CHECKOUT_RESULTS = ["success", "cancelled"] as const;
/* Set by the app itself while checkout is open in another tab, so Billing can follow the payment from here. */
export const CHECKOUT_IN_PROGRESS = "open";
export type CheckoutResult = (typeof CHECKOUT_RESULTS)[number];

/* "gs-plan-" or "gs-time-" and 20 hex digits: the API names every checkout it starts this way. */
export const paymentReferenceSchema = z
  .string()
  .regex(/^gs-(plan|time)-[a-f0-9]{20}$/);

/* The reference from a return link, or null. Bachs adds "?checkout_id=..." to the link it sends buyers back to, which can land on the end of the reference. */
export const paymentReferenceOf = (value: unknown): string | null => {
  if (typeof value !== "string") return null;
  const parsed = paymentReferenceSchema.safeParse(value.split("?")[0]);
  return parsed.success ? parsed.data : null;
};

const returnQueryOf = (result: CheckoutResult, reference?: string): string =>
  `${CHECKOUT_RESULT_PARAM}=${result}${reference ? `&${CHECKOUT_PAYMENT_PARAM}=${reference}` : ""}`;

export const billingReturnLink = (
  appOrigin: string,
  result: CheckoutResult,
  reference?: string,
): string =>
  `${appOrigin}${BILLING_APP_PATH}?${returnQueryOf(result, reference)}`;

/* For local testing: Bachs only sends buyers back to public addresses, so checkout returns through the API's public (tunnel) address, which forwards to the app at APP_URL. */
export const BILLING_RETURN_PATH = "/v1/billing/return";

export const relayedReturnLink = (
  returnOrigin: string,
  result: CheckoutResult,
  reference?: string,
): string =>
  `${returnOrigin}${BILLING_RETURN_PATH}?${returnQueryOf(result, reference)}`;

/* Changing the billing terms means raising this, so the app asks people to agree again before the next checkout. */
export const BILLING_TERMS_VERSION = "2026-12-12";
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

/* "test" is the $1 test plan: see TEST PRICES below. */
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

/* TEST PRICES: a $1 plan and $1 extra time, for checking real payments end to end. The API only offers them when BILLING_TEST_PRICES=true. To remove them, delete "test" from PLAN_IDS and PAID_PLAN_IDS, its PLANS entry, this block, and the testPrice and testPricesAvailable fields. */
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
  /* TEST PRICES: the Church plan's limits for $1, so a real payment can be tried cheaply. */
  test: {
    id: "test",
    name: "Test ($1)",
    tagline: "Church plan limits for $1, for testing payments only.",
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

export const formatUsd = (cents: number): string =>
  `$${(cents / 100).toFixed(cents % 100 === 0 ? 0 : 2)}`;

const MINIMUM_MESSAGE = `The smallest purchase is ${formatUsd(EXTRA_TIME.minimumCents)}. Add hours or outputs.`;

export const extraTimeChoiceSchema = extraTimeChoiceFieldsSchema.refine(
  (choice) => extraTimePriceCents(choice) >= EXTRA_TIME.minimumCents,
  { path: ["hours"], message: MINIMUM_MESSAGE },
);

/* Every price is charged in US dollars. With Bachs adaptive pricing, a buyer may see and pay the converted amount in their own currency; the dollar price is what is billed and invoiced. */
export const CHARGE_CURRENCY = "USD";

/* An amount in the currency's smallest unit, such as an invoice's. Invoices from before the move back to dollars may be in naira (kobo). */
export const formatMoney = (minorUnits: number, currency: string): string => {
  const code = currency.toUpperCase();
  if (code === CHARGE_CURRENCY) return formatUsd(minorUnits);
  const amount = minorUnits / 100;
  return `${code} ${amount.toLocaleString("en-US", {
    minimumFractionDigits: Number.isInteger(amount) ? 0 : 2,
    maximumFractionDigits: 2,
  })}`;
};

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
});

export type SubscriptionView = z.infer<typeof subscriptionViewSchema>;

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
  /* False when this server has no payment provider set up, so checkout is off. */
  paymentsAvailable: z.boolean(),
  /* TEST PRICES: true when this server offers the $1 test plan and $1 extra time. */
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
    /* TEST PRICES: pay $1 for this choice. Refused unless the server offers test prices. */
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
  /* The payment's reference, so the app can follow it while checkout is open. */
  reference: z.string(),
});

export type CheckoutStarted = z.infer<typeof checkoutStartedSchema>;

/* Where a payment has got to after checkout:
   confirming: waiting for Bachs to say it was paid;
   upgrading: paid, and the plan or extra time is being added to the account;
   completed: the account has what was bought;
   refunded: paid, but it duplicated a plan the account already had, so it was refunded in full;
   failed: not paid, or the checkout expired, so nothing was charged. */
export const PAYMENT_STATES = [
  "confirming",
  "upgrading",
  "completed",
  "refunded",
  "failed",
] as const;
export type PaymentState = (typeof PAYMENT_STATES)[number];

export const paymentConfirmationSchema = z.object({
  reference: z.string(),
  kind: z.enum(["plan", "extraTime"]),
  state: z.enum(PAYMENT_STATES),
  /* What was bought, such as "Church Pro plan, monthly". */
  description: z.string(),
  /* While confirming: why the latest attempt to pay failed, such as a declined card. The checkout stays open for another try. */
  failureReason: z.string().nullable(),
});

export type PaymentConfirmation = z.infer<typeof paymentConfirmationSchema>;

export const CANCEL_CONFIRMATION = "cancel";

export const cancelRequestSchema = z.object({
  confirm: z.literal(CANCEL_CONFIRMATION, {
    errorMap: () => ({ message: "Confirm that you want to cancel." }),
  }),
  reason: z.string().trim().max(255).optional(),
});

export const portalLinkSchema = z.object({ url: z.string().url() });

const INVOICE_KINDS = ["plan", "extraTime"] as const;
const INVOICE_STATUSES = ["paid", "failed", "refunded"] as const;

export const invoiceSchema = z.object({
  id: z.string(),
  kind: z.enum(INVOICE_KINDS),
  description: z.string(),
  /* In the currency's smallest unit: cents for USD (kobo for older NGN invoices). */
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
