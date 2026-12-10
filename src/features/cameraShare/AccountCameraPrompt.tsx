import { useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { Camera } from "lucide-react";
import routes from "../../routes";
import { ConfirmDialog } from "@/components/shared/ConfirmDialog";
import {
  acceptCameraRequest,
  declineCameraRequest,
  useAccountCameraStore,
  watchAccountCameraRequests,
} from "./lib/accountCameraRequests";

/* The camera never turns on by itself: the person holding this device says yes first. */
export const AccountCameraPrompt = () => {
  const incoming = useAccountCameraStore((state) => state.incoming);
  const navigate = useNavigate();

  useEffect(() => watchAccountCameraRequests(), []);

  return (
    <ConfirmDialog
      open={Boolean(incoming)}
      tone="default"
      icon={Camera}
      title="Share this camera with the Studio?"
      message={
        <>
          The Studio on{" "}
          <span className="font-semibold text-foreground">
            {incoming?.fromDeviceName || "your other device"}
          </span>{" "}
          wants to use this device&apos;s camera and microphone. It can show the
          picture on the live screen and in the live stream. You can stop
          sharing at any time.
        </>
      }
      confirmLabel="Share camera"
      cancelLabel="Not now"
      onConfirm={() => {
        if (acceptCameraRequest()) navigate(routes.cameraShare());
      }}
      onCancel={declineCameraRequest}
    />
  );
};
