import { z } from "zod";

/* First-party usage records for running GospelStudio: who is active or idle, which features are used most and least, and who is online now. Signed-in devices report what they did; admin endpoints read it back. No content, file names or stream keys are ever sent. */

export const ACTIVITY_PATH = "/v1/activity";

/* Read with the X-Admin-Key header; off when the API has no ADMIN_API_KEY. */
export const ADMIN_ACTIVITY_OVERVIEW_PATH = "/v1/admin/activity/overview";
export const ADMIN_ACTIVITY_ONLINE_PATH = "/v1/admin/activity/online";
export const ADMIN_ACTIVITY_ACCOUNTS_PATH = "/v1/admin/activity/accounts";
export const ADMIN_KEY_HEADER = "x-admin-key";

/* The part of the app a device has open. */
export const APP_AREAS = [
  "dashboard",
  "manuscripts",
  "bible",
  "scripture",
  "images",
  "videos",
  "audio",
  "themes",
  "studio",
  "presentation",
  "camera",
  "share",
  "settings",
  "account",
  "billing",
  "pricing",
  "other",
] as const;
export const appAreaSchema = z.enum(APP_AREAS);
export type AppArea = z.infer<typeof appAreaSchema>;

export const DEVICE_KINDS = ["desktop", "tablet", "phone"] as const;
export const deviceKindSchema = z.enum(DEVICE_KINDS);
export type DeviceKind = z.infer<typeof deviceKindSchema>;

/* A device reports at most this often, so a report never holds more minutes than this. */
export const ACTIVITY_REPORT_MINUTES = 5;
export const MAX_REPORTED_MINUTES = 15;
export const MAX_REPORTED_EVENTS = 100;

export const activityEventSchema = z.object({
  /* An analytics event name, such as "Manuscript Created". */
  name: z.string().regex(/^[A-Za-z][A-Za-z ]{1,62}$/),
  /* The feature it belongs to, such as "manuscripts". */
  feature: z.string().regex(/^[A-Za-z]{2,32}$/),
  at: z.string().datetime(),
});

export type ActivityEvent = z.infer<typeof activityEventSchema>;

export const activityReportSchema = z
  .object({
    deviceKind: deviceKindSchema,
    /* Whole minutes the app was open and visible since the last report, by area. */
    minutes: z
      .record(appAreaSchema, z.number().int().min(0).max(MAX_REPORTED_MINUTES))
      .default({}),
    events: z.array(activityEventSchema).max(MAX_REPORTED_EVENTS).default([]),
  })
  .refine(
    (report) =>
      Object.values(report.minutes).reduce(
        (total, minutes) => total + (minutes ?? 0),
        0,
      ) <= MAX_REPORTED_MINUTES,
    { path: ["minutes"], message: "Too many minutes in one report." },
  );

export type ActivityReport = z.infer<typeof activityReportSchema>;

/* An account counts as idle once it hasn't been seen for this long. */
export const IDLE_AFTER_DAYS = 30;
export const MAX_OVERVIEW_DAYS = 365;

export const adminOverviewQuerySchema = z.object({
  days: z.coerce.number().int().min(1).max(MAX_OVERVIEW_DAYS).default(30),
});

const countedSchema = z.object({
  count: z.number().int().min(0),
  accounts: z.number().int().min(0),
});

export const adminActivityOverviewSchema = z.object({
  generatedAt: z.string().datetime(),
  period: z.object({
    days: z.number().int(),
    from: z.string(),
    to: z.string(),
  }),
  accounts: z.object({
    total: z.number().int().min(0),
    activeToday: z.number().int().min(0),
    active7Days: z.number().int().min(0),
    active30Days: z.number().int().min(0),
    /* Seen before, but not in the last IDLE_AFTER_DAYS days. */
    idle: z.number().int().min(0),
    neverActive: z.number().int().min(0),
  }),
  onlineNow: z.object({
    accounts: z.number().int().min(0),
    devices: z.number().int().min(0),
    byArea: z.array(z.object({ area: z.string(), devices: z.number() })),
  }),
  /* Most used first; the end of the list is the least used. count is events. */
  features: z.array(countedSchema.extend({ feature: z.string() })),
  events: z.array(countedSchema.extend({ name: z.string() })),
  /* count is minutes the area was open. */
  areas: z.array(countedSchema.extend({ area: z.string() })),
  deviceKinds: z.array(countedSchema.extend({ deviceKind: z.string() })),
  dailyActive: z.array(
    z.object({
      day: z.string(),
      accounts: z.number().int(),
      minutes: z.number().int(),
    }),
  ),
});

export type AdminActivityOverview = z.infer<typeof adminActivityOverviewSchema>;

export const onlineDeviceSchema = z.object({
  sessionId: z.string(),
  deviceName: z.string(),
  area: z.string().nullable(),
  connectedAt: z.string(),
  isLive: z.boolean(),
  isRecording: z.boolean(),
});

export const onlineAccountSchema = z.object({
  accountId: z.string(),
  churchName: z.string(),
  devices: z.array(onlineDeviceSchema),
});

export type OnlineAccount = z.infer<typeof onlineAccountSchema>;

export const ACCOUNT_ACTIVITY_STATUSES = ["active", "idle", "never"] as const;

export const adminAccountsQuerySchema = z.object({
  status: z.enum(ACCOUNT_ACTIVITY_STATUSES).optional(),
  limit: z.coerce.number().int().min(1).max(500).default(100),
});

export const accountActivitySummarySchema = z.object({
  accountId: z.string(),
  churchName: z.string(),
  email: z.string(),
  signedUpAt: z.string(),
  status: z.enum(ACCOUNT_ACTIVITY_STATUSES),
  firstSeenAt: z.string().nullable(),
  lastSeenAt: z.string().nullable(),
  activeDays: z.number().int(),
  minutes: z.number().int(),
  events: z.number().int(),
  lastArea: z.string().nullable(),
  lastFeature: z.string().nullable(),
  lastDeviceKind: z.string().nullable(),
  topFeature: z.string().nullable(),
});

export type AccountActivitySummary = z.infer<
  typeof accountActivitySummarySchema
>;
