import type { SignalingScope } from "@/contracts/signalingContract";
import {
  joinAsPeer,
  sendSignal,
  signalingConfigured,
  watchPeers,
} from "../../../lib/signalingClient";

const FALLBACK_DEVICE_NAME = "Device";

const shareScope = (room: string): SignalingScope => ({
  room,
  channel: "share",
});

const requireSignaling = (): void => {
  if (!signalingConfigured) throw new Error("Signalling is not configured.");
};

export interface ShareDevice {
  id: string;
  name: string;
  lastSeen: number;
  isPaired?: boolean;
}

export interface IncomingCall {
  callerId: string;
  callerName: string;
  offerSdp: string;
}

export interface SharePresence {
  close: () => Promise<void>;
}

export const publishShareDevice = (
  room: string,
  deviceId: string,
  name: string,
): SharePresence => {
  requireSignaling();
  const leave = joinAsPeer(shareScope(room), deviceId, {
    name: name || FALLBACK_DEVICE_NAME,
    studio: null,
  });
  return {
    close: async () => leave(),
  };
};

export const watchShareDevices = (
  room: string,
  onDevices: (devices: ShareDevice[]) => void,
): (() => void) => {
  if (!signalingConfigured) return () => {};
  return watchPeers(shareScope(room), (peers) => {
    const seenAt = Date.now();
    onDevices(
      peers.map((peer) => ({
        id: peer.peerId,
        name: peer.name || FALLBACK_DEVICE_NAME,
        lastSeen: seenAt,
      })),
    );
  });
};

export interface ShareCall {
  onAnswer: (handler: (answerSdp: string) => void) => void;
  close: () => Promise<void>;
}

export const callShareDevice = (
  room: string,
  targetId: string,
  callerId: string,
  callerName: string,
  offerSdp: string,
): ShareCall => {
  requireSignaling();
  const scope = shareScope(room);
  let answerHandler: ((answerSdp: string) => void) | null = null;
  let pendingAnswer: string | null = null;

  const leave = joinAsPeer(scope, callerId, null, (from, message) => {
    if (from !== targetId || message.type !== "answer") return;
    if (answerHandler) answerHandler(message.sdp);
    else pendingAnswer = message.sdp;
  });
  sendSignal(scope, callerId, targetId, {
    type: "offer",
    sdp: offerSdp,
    name: callerName,
  });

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

export const watchIncomingCalls = (
  room: string,
  deviceId: string,
  onCall: (call: IncomingCall) => void,
): (() => void) => {
  if (!signalingConfigured) return () => {};
  return joinAsPeer(shareScope(room), deviceId, null, (from, message) => {
    if (message.type !== "offer") return;
    onCall({
      callerId: from,
      callerName: message.name || FALLBACK_DEVICE_NAME,
      offerSdp: message.sdp,
    });
  });
};

export const answerShareCall = async (
  room: string,
  deviceId: string,
  callerId: string,
  answerSdp: string,
): Promise<void> => {
  requireSignaling();
  sendSignal(shareScope(room), deviceId, callerId, {
    type: "answer",
    sdp: answerSdp,
  });
};
