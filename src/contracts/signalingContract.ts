import { z } from "zod";

/* Nearby device signalling: phone cameras find a Studio, and devices find each other to share items. Devices on the same network meet in a room named after it. No sign-in is needed, as a phone camera often has none; the server only passes WebRTC offers and answers between the devices in a room, and the media goes peer to peer. It runs on the realtime server's connection, in its own namespace. */

export const SIGNALING_NAMESPACE = "/signal";

export const SIGNALING_EVENTS = {
  /* Client to server. */
  join: "signal:join",
  leave: "signal:leave",
  watch: "signal:watch",
  unwatch: "signal:unwatch",
  send: "signal:send",
  /* Server to client. */
  peers: "signal:peers",
  message: "signal:message",
} as const;

/* "camera": phones sharing their camera with a Studio. "share": devices sending items to each other. */
export const SIGNALING_CHANNELS = ["camera", "share"] as const;
export type SignalingChannel = (typeof SIGNALING_CHANNELS)[number];

export const MAX_SIGNALING_SDP_LENGTH = 16 * 1024;

const roomSchema = z.string().regex(/^[A-Za-z0-9_-]{4,64}$/);
const peerIdSchema = z.string().regex(/^[A-Za-z0-9_-]{8,64}$/);
const sdpSchema = z.string().min(1).max(MAX_SIGNALING_SDP_LENGTH);

export const signalingScopeSchema = z.object({
  room: roomSchema,
  channel: z.enum(SIGNALING_CHANNELS),
});

export type SignalingScope = z.infer<typeof signalingScopeSchema>;

/* What other devices in the room see about a listed peer. studio links a phone camera to the Studio that showed its QR code. */
export const peerProfileSchema = z.object({
  name: z.string().trim().min(1).max(80),
  studio: z
    .string()
    .regex(/^[0-9a-f-]{8,64}$/)
    .nullable(),
});

export type PeerProfile = z.infer<typeof peerProfileSchema>;

/* A peer joins to receive messages sent to its id. With a profile it is also listed to everyone watching the room. */
export const joinRequestSchema = signalingScopeSchema.extend({
  peerId: peerIdSchema,
  profile: peerProfileSchema.nullable(),
});

export type JoinRequest = z.infer<typeof joinRequestSchema>;

export const leaveRequestSchema = signalingScopeSchema.extend({
  peerId: peerIdSchema,
});

export type LeaveRequest = z.infer<typeof leaveRequestSchema>;

export const signalingMessageSchema = z.discriminatedUnion("type", [
  z.object({
    type: z.literal("offer"),
    sdp: sdpSchema,
    /* The caller's device name, shown to the device being called. */
    name: z.string().trim().max(80).optional(),
  }),
  z.object({ type: z.literal("answer"), sdp: sdpSchema }),
]);

export type SignalingMessage = z.infer<typeof signalingMessageSchema>;

/* from must be a peer id the sender has joined with. */
export const sendRequestSchema = signalingScopeSchema.extend({
  from: peerIdSchema,
  to: peerIdSchema,
  message: signalingMessageSchema,
});

export type SendRequest = z.infer<typeof sendRequestSchema>;

export const deliveredMessageSchema = sendRequestSchema;

export type DeliveredMessage = z.infer<typeof deliveredMessageSchema>;

export const listedPeerSchema = peerProfileSchema.extend({
  peerId: peerIdSchema,
});

export type ListedPeer = z.infer<typeof listedPeerSchema>;

export const peerListSchema = signalingScopeSchema.extend({
  peers: z.array(listedPeerSchema),
});

export type PeerList = z.infer<typeof peerListSchema>;
