import { useEffect, useRef, type RefObject } from "react";
import { useResumePlaybackOnVisible } from "../../../hooks/useResumePlaybackOnVisible";

export const useStreamVideo = (
  stream: MediaStream | null,
): RefObject<HTMLVideoElement | null> => {
  const videoRef = useRef<HTMLVideoElement>(null);
  useResumePlaybackOnVisible(videoRef);

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;
    if (video.srcObject !== stream) video.srcObject = stream;
    if (stream) void video.play().catch(() => {});
  }, [stream]);

  return videoRef;
};
