import type { SignalingScope } from "@/contracts/signalingContract";
import {
  joinAsPeer,
  sendSignal,
  signalingConfigured,
  watchPeers,
} from "../../../lib/signalingClient";

const FALLBACK_DEVICE_NAME = "Phone camera";

export interface DeviceEntry {
  id: string;
  name: string;
  studio: string | null;
}

const cameraScope = (room: string): SignalingScope => ({
  room,
  channel: "camera",
});

const requireSignaling = (): void => {
  if (!signalingConfigured) throw new Error("Signalling is not configured.");
};

export interface BroadcastHandle {
  deviceId: string;
  onOffer: (handler: (offerSdp: string) => void) => void;
  sendAnswer: (answerSdp: string) => Promise<void>;
  clearCall: () => Promise<void>;
  close: () => Promise<void>;
}

/* A phone sharing its camera: listed in the room, it answers the newest offer from a Studio. An offer that arrives before onOffer is set is kept for it. */
export const publishBroadcaster = (
  room: string,
  name: string,
  studio: string | null = null,
): BroadcastHandle => {
  requireSignaling();
  const scope = cameraScope(room);
  const deviceId = crypto.randomUUID();
  let offerHandler: ((offerSdp: string) => void) | null = null;
  let pendingOffer: string | null = null;
  let viewerId: string | null = null;

  const leave = joinAsPeer(
    scope,
    deviceId,
    { name: name || FALLBACK_DEVICE_NAME, studio },
    (from, message) => {
      if (message.type !== "offer") return;
      viewerId = from;
      if (offerHandler) offerHandler(message.sdp);
      else pendingOffer = message.sdp;
    },
  );

  return {
    deviceId,
    onOffer: (handler) => {
      offerHandler = handler;
      if (pendingOffer) handler(pendingOffer);
      pendingOffer = null;
    },
    sendAnswer: async (answerSdp) => {
      if (viewerId)
        sendSignal(scope, deviceId, viewerId, {
          type: "answer",
          sdp: answerSdp,
        });
    },
    clearCall: async () => {
      pendingOffer = null;
    },
    close: async () => {
      offerHandler = null;
      leave();
    },
  };
};

export const watchBroadcasters = (
  room: string,
  onDevices: (devices: DeviceEntry[]) => void,
): (() => void) => {
  if (!signalingConfigured) return () => {};
  return watchPeers(cameraScope(room), (peers) =>
    onDevices(
      peers.map((peer) => ({
        id: peer.peerId,
        name: peer.name || FALLBACK_DEVICE_NAME,
        studio: peer.studio,
      })),
    ),
  );
};

export interface CallHandle {
  onAnswer: (handler: (answerSdp: string) => void) => void;
  close: () => Promise<void>;
}

/* A Studio asking a phone for its camera. */
export const requestStream = (
  room: string,
  deviceId: string,
  viewerId: string,
  offerSdp: string,
): CallHandle => {
  requireSignaling();
  const scope = cameraScope(room);
  let answerHandler: ((answerSdp: string) => void) | null = null;
  let pendingAnswer: string | null = null;

  const leave = joinAsPeer(scope, viewerId, null, (from, message) => {
    if (from !== deviceId || message.type !== "answer") return;
    if (answerHandler) answerHandler(message.sdp);
    else pendingAnswer = message.sdp;
  });
  sendSignal(scope, viewerId, deviceId, { type: "offer", sdp: offerSdp });

  return {
    onAnswer: (handler) => {
      answerHandler = handler;
      if (pendingAnswer) handler(pendingAnswer);
      pendingAnswer = null;
    },
    close: async () => {
      answerHandler = null;
      leave();
    },
  };
};
