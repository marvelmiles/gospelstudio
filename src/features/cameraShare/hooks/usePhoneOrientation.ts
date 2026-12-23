import { useMediaQuery } from "../../../hooks/useMediaQuery";

const PHONE_LANDSCAPE =
  "(orientation: landscape) and (max-height: 540px) and (pointer: coarse)";

export interface PhoneOrientation {
  /* The page has turned sideways on a phone, so the picture takes the whole screen. */
  isLandscape: boolean;
}

export const usePhoneOrientation = (): PhoneOrientation => {
  const isLandscape = useMediaQuery(PHONE_LANDSCAPE);
  return { isLandscape };
};
