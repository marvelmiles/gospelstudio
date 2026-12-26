import { useCallback, useEffect, useRef, type RefObject } from "react";
import type { SenderHandle } from "../../pairing/lib/senderPeer";

interface SharedViewOptions {
  videoRef: RefObject<HTMLVideoElement | null>;
  isCapturing: boolean;
  getSender: () => SenderHandle | null;
}

export interface SharedView {
  /** Call once a Studio connection exists, so it knows the view from the start. */
  adoptSender: (sender: SenderHandle) => void;
}

/* The picture on this device is cropped to its box, which changes shape in full screen and when the device turns. The Studio is told each shape, so the big screen shows the same crop. */
export const useSharedView = ({
  videoRef,
  isCapturing,
  getSender,
}: SharedViewOptions): SharedView => {
  const aspectRef = useRef<number | null>(null);

  useEffect(() => {
    const video = videoRef.current;
    if (!isCapturing || !video) return;
    const observer = new ResizeObserver(([entry]) => {
      const { width, height } = entry.contentRect;
      if (width === 0 || height === 0) return;
      aspectRef.current = width / height;
      getSender()?.setViewAspect(aspectRef.current);
    });
    observer.observe(video);
    return () => observer.disconnect();
  }, [videoRef, isCapturing, getSender]);

  const adoptSender = useCallback((sender: SenderHandle) => {
    if (aspectRef.current !== null) sender.setViewAspect(aspectRef.current);
  }, []);

  return { adoptSender };
};
