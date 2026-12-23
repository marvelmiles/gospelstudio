import { useEffect, useState, type RefObject } from "react";

/* The width over the height of the camera picture, or null until the first frame arrives. It changes when the phone turns. */
export const useVideoAspect = (
  videoRef: RefObject<HTMLVideoElement | null>,
): number | null => {
  const [aspect, setAspect] = useState<number | null>(null);

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;
    const measure = () =>
      setAspect(
        video.videoWidth > 0 && video.videoHeight > 0
          ? video.videoWidth / video.videoHeight
          : null,
      );
    measure();
    video.addEventListener("resize", measure);
    video.addEventListener("loadedmetadata", measure);
    return () => {
      video.removeEventListener("resize", measure);
      video.removeEventListener("loadedmetadata", measure);
    };
  }, [videoRef]);

  return aspect;
};
