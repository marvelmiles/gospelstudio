import { z } from "zod";
import { streamQualitySchema, streamingMeterSchema } from "./billingContract";
import { deviceIdSchema } from "./syncContract";

/* A studio asks the API for a streaming pass before it opens a live session on the relay server. The pass is signed with STREAMING_PASS_SECRET, which the relay server shares, and carries the account's limits so the relay can enforce them. */

export const STREAMING_PASS_PATH = "/v1/streaming/pass";
/* The relay server reports live time here; only relay servers can call it. */
export const STREAMING_REPORTS_PATH = "/v1/streaming/reports";

export const STREAMING_PASS_ISSUER = "gospelstudio-api";
export const STREAMING_PASS_AUDIENCE = "gospelstudio-relay";
export const STREAMING_REPORT_ISSUER = "gospelstudio-relay";
export const STREAMING_REPORT_AUDIENCE = "gospelstudio-api";

export const streamingPassRequestSchema = z.object({
  quality: streamQualitySchema,
  /* The id a device keeps when it signs out and in again, so its streaming time adds up in one row. Older apps don't send it. */
  deviceId: deviceIdSchema.optional(),
});

export type StreamingPassRequest = z.infer<typeof streamingPassRequestSchema>;

const countSchema = z.number().int().min(0);

/* Keep in step with streamingAllowanceSchema in the relay server's contracts/streamingAllowance.ts. */
export const streamingAllowanceSchema = z.object({
  accountId: z.string().min(1).max(64),
  deviceSessionId: z.string().min(1).max(64),
  deviceName: z.string().min(1).max(80),
  /* "plan", or the id of the extra time pack the stream uses. */
  meter: z.string().min(1).max(64),
  quality: streamQualitySchema,
  platformsAtOnce: countSchema,
  liveOutputsAtOnce: countSchema,
  /* Each device can send to at most this many platforms. */
  platformsPerDevice: countSchema,
  devicesAtOnce: countSchema.nullable(),
  reservedCapacity: z.boolean(),
  remainingSeconds: countSchema,
});

export type StreamingAllowance = z.infer<typeof streamingAllowanceSchema>;

export const streamingPassSchema = z.object({
  pass: z.string().min(1),
  expiresAt: z.string(),
  meter: streamingMeterSchema,
  allowance: streamingAllowanceSchema,
});

export type StreamingPass = z.infer<typeof streamingPassSchema>;

const MAX_REPORTED_SESSIONS = 5000;

/* Keep in step with the relay server's contracts/streamingAllowance.ts. */
export const streamingReportSchema = z.object({
  relayId: z.string().regex(/^[A-Za-z0-9_.:-]{1,64}$/),
  sessions: z
    .array(
      z.object({
        relaySessionId: z.string().regex(/^[A-Za-z0-9_-]{16,64}$/),
        accountId: z.string().min(1).max(64),
        deviceSessionId: z.string().min(1).max(64),
        deviceName: z.string().min(1).max(80),
        meter: z.string().min(1).max(64),
        startedAt: z.string().datetime(),
        /* Seconds live since the previous report for this session. */
        liveSeconds: z.number().int().min(0).max(3600),
        liveOutputs: countSchema.max(100),
        platforms: z.array(z.string().min(1).max(200)).max(100),
        ended: z.boolean(),
      }),
    )
    .max(MAX_REPORTED_SESSIONS),
});

export type StreamingReport = z.infer<typeof streamingReportSchema>;
export type ReportedSession = StreamingReport["sessions"][number];

export const streamingVerdictSchema = z.object({
  sessions: z.array(
    z.object({
      relaySessionId: z.string(),
      action: z.enum(["continue", "stop"]),
      remainingSeconds: countSchema.nullable(),
      message: z.string().nullable(),
    }),
  ),
});

export type StreamingVerdict = z.infer<typeof streamingVerdictSchema>;
export type SessionVerdict = StreamingVerdict["sessions"][number];
