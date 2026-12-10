import { create } from "zustand";
import type { IncomingCameraSignal } from "@/contracts/realtimeContract";
import { sendCameraSignal } from "../../realtime/realtimeSocket";
import { onRealtime } from "../../realtime/realtimeEvents";

/** A Studio on another device of this account asking for this device's camera. */
export interface AccountCameraRequest {
  from: string;
  fromDeviceName: string;
  callId: string;
  offerSdp: string;
}

interface AccountCameraState {
  /** Waiting for this device's user to accept or decline. */
  incoming: AccountCameraRequest | null;
  /** Accepted: the Share camera page answers it. */
  accepted: AccountCameraRequest | null;
}

export const useAccountCameraStore = create<AccountCameraState>()(() => ({
  incoming: null,
  accepted: null,
}));

const isSameCall = (
  request: AccountCameraRequest | null,
  from: string,
  callId: string,
): boolean => request?.from === from && request.callId === callId;

const onCameraSignal = ({
  from,
  fromDeviceName,
  signal,
}: IncomingCameraSignal) => {
  const { incoming, accepted } = useAccountCameraStore.getState();
  switch (signal.type) {
    case "offer": {
      /* Restarts and repeats of an accepted call are answered by the sharing panel. */
      if (signal.isRestart) return;
      if (
        isSameCall(incoming, from, signal.callId) ||
        isSameCall(accepted, from, signal.callId)
      )
        return;
      if (incoming || accepted) {
        sendCameraSignal(from, { type: "decline", callId: signal.callId });
        return;
      }
      useAccountCameraStore.setState({
        incoming: {
          from,
          fromDeviceName,
          callId: signal.callId,
          offerSdp: signal.sdp,
        },
      });
      return;
    }
    case "hangup":
      if (isSameCall(incoming, from, signal.callId))
        useAccountCameraStore.setState({ incoming: null });
      return;
    default:
      return;
  }
};

export const watchAccountCameraRequests = (): (() => void) =>
  onRealtime("cameraSignal", onCameraSignal);

export const acceptCameraRequest = (): AccountCameraRequest | null => {
  const { incoming } = useAccountCameraStore.getState();
  if (!incoming) return null;
  useAccountCameraStore.setState({ incoming: null, accepted: incoming });
  return incoming;
};

export const declineCameraRequest = (): void => {
  const { incoming } = useAccountCameraStore.getState();
  if (!incoming) return;
  sendCameraSignal(incoming.from, { type: "decline", callId: incoming.callId });
  useAccountCameraStore.setState({ incoming: null });
};

/** Ends the accepted share; the Studio is told unless it was the one that hung up. */
export const endAccountCameraShare = (tellStudio: boolean): void => {
  const { accepted } = useAccountCameraStore.getState();
  if (!accepted) return;
  if (tellStudio)
    sendCameraSignal(accepted.from, {
      type: "hangup",
      callId: accepted.callId,
    });
  useAccountCameraStore.setState({ accepted: null });
};

let pendingEnd: number | undefined;

/* Leaving the Share camera page ends the share. The end waits a tick so a remount (React's development double run) keeps it going. */
export const keepAccountCameraShare = (): void => {
  window.clearTimeout(pendingEnd);
};

export const endAccountCameraShareSoon = (): void => {
  window.clearTimeout(pendingEnd);
  pendingEnd = window.setTimeout(() => endAccountCameraShare(true), 0);
};
