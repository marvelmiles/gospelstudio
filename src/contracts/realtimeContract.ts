import { z } from "zod";
import { appAreaSchema } from "./activityContract";
import { deviceIdSchema } from "./syncContract";

export const REALTIME_PATH = "/v1/realtime";

export const REALTIME_EVENTS = {
  ready: "realtime:ready",
  libraryChanged: "library:changed",
  accountChanged: "account:changed",
  sessionsChanged: "sessions:changed",
  sessionEnded: "session:ended",
  presenceChanged: "presence:changed",
  setActivity: "activity:set",
  /* Which part of the app the device has open, for the admin view of who is online. */
  setArea: "area:set",
  cameraSignal: "camera:signal",
} as const;

export const REALTIME_ERRORS = {
  unauthorized: "unauthorized",
  unavailable: "unavailable",
} as const;

export const MAX_LIVE_PLATFORMS = 10;

const isoTimeSchema = z.string().datetime();

export const realtimeAuthSchema = z.object({
  token: z.string().min(1).max(4096),
  deviceId: deviceIdSchema,
});

export type RealtimeAuth = z.infer<typeof realtimeAuthSchema>;

export const realtimeReadySchema = z.object({
  sessionId: z.string().min(1),
  serverTime: isoTimeSchema,
});

export type RealtimeReady = z.infer<typeof realtimeReadySchema>;

export const libraryChangedSchema = z.object({
  sequence: z.number().int().positive(),
  deviceId: z.string(),
  serverTime: isoTimeSchema,
});

export type LibraryChanged = z.infer<typeof libraryChangedSchema>;

export const accountChangedSchema = z.object({
  logoChanged: z.boolean(),
  /* The plan, extra time or streaming meter changed, so devices refresh what they show. */
  billingChanged: z.boolean().optional(),
});

export type AccountChanged = z.infer<typeof accountChangedSchema>;

export const SESSION_END_REASONS = [
  "signed-out",
  "password-changed",
  "account-deleted",
] as const;

export const sessionEndedSchema = z.object({
  reason: z.enum(SESSION_END_REASONS),
});

export type SessionEnded = z.infer<typeof sessionEndedSchema>;

export const LIVE_PLATFORM_STATES = ["connecting", "live", "problem"] as const;

export const liveStreamActivitySchema = z.object({
  status: z.enum(["starting", "live", "stopping"]),
  startedAt: isoTimeSchema.nullable(),
  platforms: z
    .array(
      z.object({
        platform: z.string().regex(/^[a-z0-9-]{1,32}$/),
        state: z.enum(LIVE_PLATFORM_STATES),
      }),
    )
    .max(MAX_LIVE_PLATFORMS),
});

export type LiveStreamActivity = z.infer<typeof liveStreamActivitySchema>;

export const recordingActivitySchema = z.object({
  status: z.enum(["starting", "recording", "paused", "saving"]),
  elapsedMs: z.number().int().min(0),
  runningSince: isoTimeSchema.nullable(),
});

export type RecordingActivity = z.infer<typeof recordingActivitySchema>;

export const deviceActivitySchema = z.object({
  liveStream: liveStreamActivitySchema.nullable(),
  recording: recordingActivitySchema.nullable(),
});

export type DeviceActivity = z.infer<typeof deviceActivitySchema>;

export const areaUpdateSchema = z.object({ area: appAreaSchema.nullable() });

export type AreaUpdate = z.infer<typeof areaUpdateSchema>;

export const IDLE_DEVICE_ACTIVITY: DeviceActivity = {
  liveStream: null,
  recording: null,
};

export const presentDeviceSchema = z.object({
  sessionId: z.string().min(1),
  deviceName: z.string(),
  connectedAt: isoTimeSchema,
  activity: deviceActivitySchema,
});

export type PresentDevice = z.infer<typeof presentDeviceSchema>;

export const presenceSchema = z.object({
  devices: z.array(presentDeviceSchema),
  serverTime: isoTimeSchema,
});

export type Presence = z.infer<typeof presenceSchema>;

/* Account cameras: a Studio asks another signed-in device of the same account for its camera. The server only passes these messages between the account's own devices; the video itself goes peer to peer over WebRTC. */
export const MAX_CAMERA_SDP_LENGTH = 12 * 1024;

export const cameraCallIdSchema = z
  .string()
  .regex(/^[A-Za-z0-9_-]{8,64}$/, "The camera call id is not valid.");

const sdpSchema = z.string().min(1).max(MAX_CAMERA_SDP_LENGTH);

export const cameraSignalSchema = z.discriminatedUnion("type", [
  /* From the Studio: the first offer, then a new one to restart a dropped connection. */
  z.object({
    type: z.literal("offer"),
    callId: cameraCallIdSchema,
    sdp: sdpSchema,
    isRestart: z.boolean(),
  }),
  /* From the camera device. */
  z.object({
    type: z.literal("answer"),
    callId: cameraCallIdSchema,
    sdp: sdpSchema,
  }),
  z.object({ type: z.literal("decline"), callId: cameraCallIdSchema }),
  /* From either side: the camera is no longer wanted, or no longer shared. */
  z.object({ type: z.literal("hangup"), callId: cameraCallIdSchema }),
]);

export type CameraSignal = z.infer<typeof cameraSignalSchema>;

export const outgoingCameraSignalSchema = z.object({
  to: z.string().min(1).max(64),
  signal: cameraSignalSchema,
});

export type OutgoingCameraSignal = z.infer<typeof outgoingCameraSignalSchema>;

export const incomingCameraSignalSchema = z.object({
  from: z.string().min(1),
  fromDeviceName: z.string(),
  signal: cameraSignalSchema,
});

export type IncomingCameraSignal = z.infer<typeof incomingCameraSignalSchema>;
