import {
  useCallback,
  useEffect,
  useEffectEvent,
  useRef,
  useState,
} from "react";
import type { CameraSignal } from "@/contracts/realtimeContract";
import { useStore } from "../../store/useStore";
import { ConnectionBadge } from "../pairing/ConnectionBadge";
import { PairingStatusLine } from "../pairing/PairingStatusLine";
import { openCamera } from "../pairing/lib/cameras";
import { createSender, type SenderHandle } from "../pairing/lib/senderPeer";
import { sendCameraSignal } from "../realtime/realtimeSocket";
import { onRealtime } from "../realtime/realtimeEvents";
import { broadcastPhaseBadge, type BroadcastPhase } from "./lib/shareBadge";
import {
  endAccountCameraShare,
  endAccountCameraShareSoon,
  keepAccountCameraShare,
  type AccountCameraRequest,
} from "./lib/accountCameraRequests";
import { SharingCameraCard } from "./SharingCameraCard";
import { useSharingCamera } from "./hooks/useSharingCamera";

interface AccountSharePanelProps {
  request: AccountCameraRequest;
  onStopped: () => void;
}

/* Shares this camera with a Studio on another device of the same account. The account's realtime connection carries the offer and answers; a dropped picture is restarted by the Studio's new offers. */
export const AccountSharePanel = ({
  request,
  onStopped,
}: AccountSharePanelProps) => {
  const pushToast = useStore((s) => s.pushToast);
  const [phase, setPhase] = useState<BroadcastPhase>("starting");
  const [isViewerLive, setIsViewerLive] = useState(false);
  const senderRef = useRef<SenderHandle | null>(null);
  const getSender = useCallback(() => senderRef.current, []);
  const camera = useSharingCamera(getSender);
  const { attachStream, stopCapture, adoptSender } = camera;

  const stopFromStudio = useEffectEvent(() => {
    pushToast("The Studio stopped using this camera.");
    endAccountCameraShare(false);
    onStopped();
  });

  const fail = useEffectEvent((message: string) => {
    pushToast(message, "error");
    endAccountCameraShare(true);
    onStopped();
  });

  useEffect(() => {
    keepAccountCameraShare();
    return endAccountCameraShareSoon;
  }, []);

  useEffect(() => {
    let isCancelled = false;
    let firstAnswer: string | null = null;
    let queue = Promise.resolve();

    const answer = (sdp: string) =>
      sendCameraSignal(request.from, {
        type: "answer",
        callId: request.callId,
        sdp,
      });

    const onSignal = async (signal: CameraSignal) => {
      if (signal.type === "hangup") {
        stopFromStudio();
        return;
      }
      if (signal.type !== "offer") return;
      const sender = senderRef.current;
      if (!signal.isRestart) {
        /* The Studio repeats its first offer until an answer arrives, so a lost answer is sent again. */
        if (firstAnswer) answer(firstAnswer);
        return;
      }
      if (!sender) return;
      const restartAnswer = await sender.answerRestartOffer(signal.sdp);
      if (!isCancelled) answer(restartAnswer);
    };

    const stopListening = onRealtime("cameraSignal", ({ from, signal }) => {
      if (from !== request.from || signal.callId !== request.callId) return;
      queue = queue.then(() => onSignal(signal)).catch(() => {});
    });

    const start = async () => {
      let stream: MediaStream;
      try {
        stream = await openCamera();
      } catch {
        if (!isCancelled)
          fail("Couldn't open the camera. Allow camera access and try again.");
        return;
      }
      if (isCancelled) {
        stream.getTracks().forEach((track) => track.stop());
        return;
      }
      attachStream(stream);
      setPhase("connecting");
      try {
        const sender = await createSender({
          offerSdp: request.offerSdp,
          stream,
          onStatus: (status) => {
            if (isCancelled) return;
            if (
              status === "live" ||
              status === "reconnecting" ||
              status === "failed"
            )
              setPhase(status === "failed" ? "reconnecting" : status);
          },
          onViewerLive: (live) => {
            if (!isCancelled) setIsViewerLive(live);
          },
        });
        if (isCancelled) {
          sender.close();
          return;
        }
        senderRef.current = sender;
        adoptSender(sender);
        firstAnswer = sender.reply;
        answer(sender.reply);
      } catch {
        if (!isCancelled)
          fail(
            "Couldn't connect to the Studio. Ask for the camera again there.",
          );
      }
    };

    void start();

    return () => {
      isCancelled = true;
      stopListening();
      senderRef.current?.close();
      senderRef.current = null;
      stopCapture();
    };
  }, [attachStream, stopCapture, adoptSender, request]);

  const stop = () => {
    endAccountCameraShare(true);
    onStopped();
  };

  return (
    <div className="mx-auto max-w-115">
      <SharingCameraCard
        videoRef={camera.videoRef}
        badge={
          <ConnectionBadge
            status={broadcastPhaseBadge(phase, isViewerLive)}
            size="sm"
          />
        }
        statusLine={
          <AccountShareStatusLine
            phase={phase}
            isViewerLive={isViewerLive}
            studioName={request.fromDeviceName}
          />
        }
        isAudioOn={camera.isAudioOn}
        onToggleAudio={() => void camera.toggleAudio()}
        facing={camera.facing}
        hasMultipleCameras={camera.hasMultipleCameras}
        onFlip={() => void camera.flipCamera()}
        zoom={camera.zoom}
        zoomRange={camera.zoomRange}
        onZoom={camera.setZoom}
        onStop={stop}
      />
    </div>
  );
};

const AccountShareStatusLine = ({
  phase,
  isViewerLive,
  studioName,
}: {
  phase: BroadcastPhase;
  isViewerLive: boolean;
  studioName: string;
}) => {
  switch (phase) {
    case "starting":
      return (
        <PairingStatusLine isBusy>Getting your camera ready</PairingStatusLine>
      );
    case "connecting":
    case "waiting":
      return (
        <PairingStatusLine isBusy>
          Connecting to the Studio on {studioName || "your other device"}
        </PairingStatusLine>
      );
    case "reconnecting":
    case "failed":
      return (
        <PairingStatusLine isBusy>
          Connection interrupted. Reconnecting
        </PairingStatusLine>
      );
    default:
      return (
        <PairingStatusLine>
          {isViewerLive
            ? "You're on the live screen."
            : `You're connected to the Studio on ${studioName || "your other device"}.`}
        </PairingStatusLine>
      );
  }
};
