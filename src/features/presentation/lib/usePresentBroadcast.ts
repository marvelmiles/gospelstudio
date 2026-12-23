import { useEffect, useEffectEvent, useRef, type RefObject } from "react";
import {
  MEDIA_SYNC_INTERVAL_MS,
  openPresentChannel,
  type PresentState,
} from "../../../lib/presentChannel";

export interface MediaSyncSource {
  isActive: boolean;
  playing: boolean;
  rate: number;
  getTime: () => number;
}

type ChannelRef = RefObject<BroadcastChannel | null>;

const useMediaSync = (
  channelRef: ChannelRef,
  isLive: boolean,
  { isActive, playing, rate, getTime }: MediaSyncSource,
) => {
  useEffect(() => {
    if (!isLive || !isActive) return;
    const publish = () =>
      channelRef.current?.postMessage({
        type: "media-sync",
        sync: { time: getTime(), at: Date.now(), playing, rate },
      });
    publish();
    const timer = window.setInterval(publish, MEDIA_SYNC_INTERVAL_MS);
    return () => window.clearInterval(timer);
  }, [channelRef, isLive, isActive, playing, rate, getTime]);
};

export const usePresentBroadcast = (
  isLive: boolean,
  state: PresentState | null,
  media: MediaSyncSource,
  onPanBy?: (dx: number, dy: number) => void,
) => {
  const channelRef = useRef<BroadcastChannel | null>(null);
  const sendState = useEffectEvent((channel: BroadcastChannel) => {
    if (state) channel.postMessage({ type: "state", state });
  });
  const panFromBigScreen = useEffectEvent((dx: number, dy: number) =>
    onPanBy?.(dx, dy),
  );

  useEffect(() => {
    if (state) channelRef.current?.postMessage({ type: "state", state });
  }, [state]);

  useEffect(() => {
    if (!isLive) return;
    const channel = openPresentChannel((message) => {
      if (message.type === "request-state") sendState(channel);
      if (message.type === "pan-by") panFromBigScreen(message.dx, message.dy);
    });
    channelRef.current = channel;
    sendState(channel);
    return () => {
      channel.close();
      channelRef.current = null;
    };
  }, [isLive]);

  useMediaSync(channelRef, isLive, media);
};
