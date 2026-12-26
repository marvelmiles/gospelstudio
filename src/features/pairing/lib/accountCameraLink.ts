import type { CameraSignal } from "@/contracts/realtimeContract";
import { onRealtime } from "../../realtime/realtimeEvents";
import { sendCameraSignal } from "../../realtime/realtimeSocket";
import type { BroadcasterCallbacks, BroadcasterLink } from "./broadcasterLink";
import { createReceiver } from "./receiverPeer";
import type { PeerStatus } from "./peerStatus";

const OFFER_RETRY_MS = 8000;
const RECONNECT_WINDOW_MS = 3 * 60 * 1000;

export interface AccountCameraRoute {
  /** The realtime session of the account's other device. */
  sessionId: string;
}

const newCameraCallId = (): string => crypto.randomUUID().replace(/-/g, "");

/* The Studio asks another signed-in device of the same account for its camera. Messages go through the account's realtime connection, which only reaches that account's devices; the video goes straight between the two devices. */
export const linkAccountCamera = async (
  route: AccountCameraRoute,
  callbacks: BroadcasterCallbacks,
): Promise<BroadcasterLink> => {
  const callId = newCameraCallId();
  let isClosed = false;
  let isAnswered = false;
  let pendingOffer: { sdp: string; isRestart: boolean } | null = null;
  let offerTimer: number | null = null;
  let reconnectStartedAt: number | null = null;

  const stopOffering = (): void => {
    if (offerTimer !== null) window.clearTimeout(offerTimer);
    offerTimer = null;
  };

  /* Offers are resent until an answer arrives, which covers a realtime connection that dropped for a moment. */
  const sendOffer = (sdp: string, isRestart: boolean): void => {
    stopOffering();
    pendingOffer = { sdp, isRestart };
    isAnswered = false;
    const attempt = () => {
      if (isClosed || isAnswered || !pendingOffer) return;
      sendCameraSignal(route.sessionId, {
        type: "offer",
        callId,
        sdp: pendingOffer.sdp,
        isRestart: pendingOffer.isRestart,
      });
      offerTimer = window.setTimeout(attempt, OFFER_RETRY_MS);
    };
    attempt();
  };

  const reconnect = async (): Promise<void> => {
    if (isClosed) return;
    reconnectStartedAt ??= Date.now();
    if (Date.now() - reconnectStartedAt > RECONNECT_WINDOW_MS) {
      stopOffering();
      callbacks.onStatus("failed");
      callbacks.onGaveUp?.();
      return;
    }
    try {
      sendOffer(await receiver.createRestartOffer(), true);
    } catch {
      offerTimer = window.setTimeout(() => void reconnect(), OFFER_RETRY_MS);
    }
  };

  const handleStatus = (status: PeerStatus): void => {
    if (isClosed) return;
    if (status === "live") {
      reconnectStartedAt = null;
      stopOffering();
    }
    if (status === "failed") {
      callbacks.onStatus("reconnecting");
      void reconnect();
      return;
    }
    callbacks.onStatus(status);
  };

  const receiver = await createReceiver({
    onStream: (stream) => {
      if (!isClosed) callbacks.onStream(stream);
    },
    onStatus: handleStatus,
    onAudioShared: (shared) => {
      if (!isClosed) callbacks.onAudioShared?.(shared);
    },
    onViewAspect: (aspect) => {
      if (!isClosed) callbacks.onViewAspect?.(aspect);
    },
  });

  const onSignal = (signal: CameraSignal): void => {
    switch (signal.type) {
      case "answer":
        if (isAnswered) return;
        isAnswered = true;
        stopOffering();
        void receiver.accept(signal.sdp).catch(() => {
          if (!isClosed) void reconnect();
        });
        return;
      case "decline":
        close();
        callbacks.onRejected?.();
        return;
      case "hangup":
        close();
        callbacks.onStatus("failed");
        callbacks.onGaveUp?.();
        return;
      default:
        return;
    }
  };

  const stopListening = onRealtime("cameraSignal", ({ from, signal }) => {
    if (isClosed || from !== route.sessionId || signal.callId !== callId)
      return;
    onSignal(signal);
  });

  const close = (): void => {
    if (isClosed) return;
    isClosed = true;
    stopOffering();
    stopListening();
    receiver.close();
  };

  sendOffer(receiver.invite, false);

  return {
    setViewerLive: (live) => receiver.setViewerLive(live),
    close: () => {
      if (isClosed) return;
      sendCameraSignal(route.sessionId, { type: "hangup", callId });
      close();
    },
  };
};
