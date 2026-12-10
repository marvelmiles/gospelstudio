import type { DeviceKind } from "@/contracts/activityContract";

const PHONE_MAX_SHORT_SIDE_PX = 600;

export const deviceKindOf = (
  hasCoarsePointer: boolean,
  screenShortSide: number,
): DeviceKind => {
  if (!hasCoarsePointer) return "desktop";
  return screenShortSide < PHONE_MAX_SHORT_SIDE_PX ? "phone" : "tablet";
};

export const currentDeviceKind = (): DeviceKind =>
  deviceKindOf(
    window.matchMedia?.("(pointer: coarse)").matches ?? false,
    Math.min(window.screen.width, window.screen.height),
  );
