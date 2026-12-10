import { z } from "zod";

/* The relay server's side of streaming passes and usage reports. The API signs passes with STREAMING_PASS_SECRET, and the relay server signs its reports with the same secret. Keep these schemas in step with the API's contracts/streamingContract.ts. */

export const STREAMING_PASS_ISSUER = "gospelstudio-api";
export const STREAMING_PASS_AUDIENCE = "gospelstudio-relay";
export const STREAMING_REPORT_ISSUER = "gospelstudio-relay";
export const STREAMING_REPORT_AUDIENCE = "gospelstudio-api";
export const STREAMING_REPORTS_API_PATH = "/v1/streaming/reports";

const RELAY_QUALITIES = ["hd", "fullHd"] as const;
const countSchema = z.number().int().min(0);

export const streamingAllowanceSchema = z.object({
  accountId: z.string().min(1).max(64),
  deviceSessionId: z.string().min(1).max(64),
  deviceName: z.string().min(1).max(80),
  meter: z.string().min(1).max(64),
  quality: z.enum(RELAY_QUALITIES),
  platformsAtOnce: countSchema,
  liveOutputsAtOnce: countSchema,
  platformsPerDevice: countSchema,
  devicesAtOnce: countSchema.nullable(),
  reservedCapacity: z.boolean(),
  remainingSeconds: countSchema,
});

export type StreamingAllowance = z.infer<typeof streamingAllowanceSchema>;
export type RelayQuality = StreamingAllowance["quality"];

export const reportedSessionSchema = z.object({
  relaySessionId: z.string(),
  accountId: z.string(),
  deviceSessionId: z.string(),
  deviceName: z.string(),
  meter: z.string(),
  startedAt: z.string(),
  liveSeconds: z.number().int().min(0).max(3600),
  liveOutputs: countSchema,
  platforms: z.array(z.string()),
  ended: z.boolean(),
});

export type ReportedSession = z.infer<typeof reportedSessionSchema>;

export interface StreamingReport {
  relayId: string;
  sessions: ReportedSession[];
}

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

/* Known platforms by their ingest host. Two Facebook pages count as one platform; each other RTMP server address counts as its own. */
const PLATFORM_HOSTS: readonly (readonly [string, string])[] = [
  ["youtube.com", "youtube"],
  ["facebook.com", "facebook"],
  ["fbcdn.net", "instagram"],
  ["instagram.com", "instagram"],
  ["global-contribute.live-video.net", "kick"],
  ["contribute.live-video.net", "twitch"],
  ["twitch.tv", "twitch"],
  ["tiktokcdn.com", "tiktok"],
  ["tiktokcdn-us.com", "tiktok"],
  ["tiktok.com", "tiktok"],
  ["pscp.tv", "x"],
  ["periscope.tv", "x"],
  ["x.com", "x"],
  ["linkedin.com", "linkedin"],
];

const hostMatches = (host: string, suffix: string): boolean =>
  host === suffix || host.endsWith(`.${suffix}`);

export const platformKeyOf = (streamUrl: string): string => {
  let url: URL;
  try {
    url = new URL(streamUrl);
  } catch {
    return `custom:${streamUrl.slice(0, 120)}`;
  }
  const host = url.hostname.toLowerCase();
  const known = PLATFORM_HOSTS.find(([suffix]) => hostMatches(host, suffix));
  if (known) return known[1];
  const app = url.pathname.split("/").filter(Boolean)[0] ?? "";
  return `custom:${host}/${app}`;
};

/* The most the relay accepts from a studio at each quality, with room for bursts and sound. */
export const MAX_INGEST_KBPS_FOR: Record<RelayQuality, number> = {
  hd: 4000,
  fullHd: 7500,
};
