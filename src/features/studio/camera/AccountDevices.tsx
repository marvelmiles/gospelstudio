import { useState } from "react";
import { MonitorSmartphone, Send } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";
import { InfoTip } from "@/components/shared/InfoTip";
import { useAuthStore } from "../../account/session/authStore";
import { otherDevicesOf, useRealtimeStore } from "../../realtime/realtimeStore";
import { connectAccountCamera } from "../lib/remoteCameras";
import { useSourceState } from "../store/cameraStore";

interface AccountDevicesProps {
  pairingId: string;
}

/* Every other device signed in to the account can be asked for its camera, wherever it is: the request goes through the account, the picture straight between the devices. */
export const AccountDevices = ({ pairingId }: AccountDevicesProps) => {
  const isSignedIn = useAuthStore((state) => state.status === "signedIn");
  const realtimeStatus = useRealtimeStore((state) => state.status);
  const presentDevices = useRealtimeStore((state) => state.devices);
  const sessionId = useRealtimeStore((state) => state.sessionId);
  const devices = otherDevicesOf({ devices: presentDevices, sessionId });
  const [askedSessionId, setAskedSessionId] = useState<string | null>(null);
  const { status, message } = useSourceState(pairingId);
  const isAsking = Boolean(askedSessionId) && status !== "missing";

  if (!isSignedIn) return null;

  const ask = (device: { sessionId: string; deviceName: string }) => {
    setAskedSessionId(device.sessionId);
    void connectAccountCamera(pairingId, device);
  };

  return (
    <section
      aria-label="Your signed-in devices"
      className="flex flex-col gap-2"
    >
      <h3 className="m-0 flex items-center gap-1 text-[12.5px] font-semibold text-muted-foreground">
        Your devices
        <InfoTip title="Your devices" align="start">
          Devices signed in to your account show up here, with no QR code or
          pairing code. Ask one for its camera and accept on that device. Its
          picture can go on the live screen and into the live stream like any
          other camera. The video goes straight between the devices, so keep
          them on the same network.
        </InfoTip>
      </h3>
      {realtimeStatus !== "connected" ? (
        <p className="m-0 text-[12.5px] text-muted-foreground">
          Connecting to your account to find your other devices.
        </p>
      ) : devices.length === 0 ? (
        <p className="m-0 text-[12.5px] leading-relaxed text-muted-foreground">
          No other device is signed in right now. Sign in to GospelStudio on a
          phone or laptop with the same email and it appears here.
        </p>
      ) : (
        <ul className="m-0 flex list-none flex-col gap-2 p-0">
          {devices.map((device) => {
            const isAsked = device.sessionId === askedSessionId;
            const hasFailed = isAsked && status === "missing";
            return (
              <li
                key={device.sessionId}
                className="flex items-center gap-3 rounded-xl border border-border bg-background px-3.5 py-3"
              >
                <span className="grid size-9.5 shrink-0 place-items-center rounded-[10px] bg-secondary text-primary">
                  <MonitorSmartphone size={18} />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm font-semibold text-foreground">
                    {device.deviceName}
                  </span>
                  {isAsked && (
                    <span
                      className={
                        hasFailed
                          ? "block text-[12.5px] font-medium text-destructive-soft"
                          : "block text-[12px] text-muted-foreground"
                      }
                    >
                      {hasFailed
                        ? "The device said no or stopped sharing. Ask again."
                        : status === "starting" && !message
                          ? "Getting ready to connect."
                          : (message ?? "Accept on that device to connect.")}
                    </span>
                  )}
                </span>
                {isAsked && !hasFailed ? (
                  <Spinner size={16} />
                ) : (
                  <Button
                    size="sm"
                    disabled={isAsking}
                    onClick={() => ask(device)}
                  >
                    <Send size={14} />
                    {hasFailed ? "Ask again" : "Ask for camera"}
                  </Button>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
};
