import { useEffect, useState } from "react";
import { useMediaQuery } from "../../../hooks/useMediaQuery";
import { isHeldSideways } from "../lib/phoneOrientation";

const PHONE_LANDSCAPE =
  "(orientation: landscape) and (max-height: 540px) and (pointer: coarse)";
const UPRIGHT_SCREEN = "(orientation: portrait)";

export interface PhoneOrientation {
  /* The page has turned sideways on a phone, so the picture takes the whole screen. */
  isLandscape: boolean;
  /* The phone is sideways but its screen stayed upright, as with a rotation lock on. */
  isStuckUpright: boolean;
}

export const usePhoneOrientation = (): PhoneOrientation => {
  const isLandscape = useMediaQuery(PHONE_LANDSCAPE);
  const isUprightScreen = useMediaQuery(UPRIGHT_SCREEN);
  const [isSideways, setIsSideways] = useState(false);

  useEffect(() => {
    if (typeof DeviceOrientationEvent === "undefined") return;
    const read = (event: DeviceOrientationEvent) =>
      setIsSideways(isHeldSideways(event.beta, event.gamma));
    window.addEventListener("deviceorientation", read);
    return () => window.removeEventListener("deviceorientation", read);
  }, []);

  return { isLandscape, isStuckUpright: isSideways && isUprightScreen };
};
