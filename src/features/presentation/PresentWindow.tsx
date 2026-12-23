import { useEffect, useMemo, useRef, useState } from "react";
import { useMediaLibrary } from "../../hooks/useMediaLibrary";
import { useStore } from "../../store/useStore";
import { useBgMap } from "../../hooks/useBgMap";
import { useProjectionFullscreen } from "../../hooks/useProjectionFullscreen";
import { useViewShortcuts } from "../../hooks/useViewShortcuts";
import {
  MEDIA_SYNC_TOLERANCE_SECONDS,
  openPresentChannel,
  syncedPosition,
  type PresentState,
} from "../../lib/presentChannel";
import type { VideoSurfaceHandle } from "../../components/media/VideoSurface";
import { useDeck } from "./useDeck";
import { applyPresentAssets } from "./lib/presentAssets";
import { usePreloadNeighborSlides } from "./lib/usePreloadNeighborSlides";
import { buildStageFrame } from "./stageContent";
import { Stage } from "./Stage";
import { documentTitle } from "../../lib/appInfo";

export const PresentWindow = () => {
  const prefs = useStore((s) => s.prefs);
  const load = useStore((s) => s.load);

  const [state, setState] = useState<PresentState | null>(null);
  const { toggle: toggleFullscreen } = useProjectionFullscreen();
  useViewShortcuts({ onToggleFullscreen: toggleFullscreen });
  const lastReloadKey = useRef<string>("");
  const videoRef = useRef<VideoSurfaceHandle>(null);
  const channelRef = useRef<BroadcastChannel | null>(null);

  useEffect(() => {
    const channel = openPresentChannel((msg) => {
      if (msg.type === "state") {
        if (msg.state.assets) applyPresentAssets(msg.state.assets);
        setState(msg.state);
        return;
      }
      if (msg.type !== "media-sync") return;
      const surface = videoRef.current;
      if (!surface) return;
      const expected = syncedPosition(msg.sync);
      if (
        Math.abs(surface.getCurrentTime() - expected) >
        MEDIA_SYNC_TOLERANCE_SECONDS
      )
        surface.seekTo(expected);
    });
    channelRef.current = channel;
    channel.postMessage({ type: "request-state" });
    return () => {
      channelRef.current = null;
      channel.close();
    };
  }, []);

  useEffect(() => {
    document.title = documentTitle("Live");
    document.body.classList.add("bg-stage");
  }, []);

  const claimFocus = () => {
    try {
      window.focus();
    } catch {}
  };

  const override = useMemo(
    () => ({ doc: state?.doc, item: state?.item }),
    [state?.doc, state?.item],
  );
  const deck = useDeck(state?.kind, state?.id, override);
  const bgMap = useBgMap();

  useEffect(() => {
    if (!state || state.doc) return;
    const stale = !deck || (!state.item && state.rev && deck.rev !== state.rev);
    if (!stale) return;
    const key = `${state.kind}:${state.id}:${state.rev || ""}`;
    if (lastReloadKey.current === key) return;
    lastReloadKey.current = key;
    void load();
    const timer = window.setTimeout(() => {
      if (lastReloadKey.current === key) lastReloadKey.current = "";
    }, 1500);
    return () => window.clearTimeout(timer);
  }, [state, deck, load]);

  const library = useMediaLibrary();
  usePreloadNeighborSlides(deck, state?.slideIndex ?? 0, bgMap, library);
  const frame =
    deck && state
      ? buildStageFrame(
          deck,
          deck.slides[state.slideIndex],
          bgMap,
          prefs.transition,
          library,
        )
      : null;

  if (!state || !frame) {
    return (
      <div onPointerDown={claimFocus} className="fixed inset-0 bg-stage" />
    );
  }

  return (
    <div onPointerDown={claimFocus} className="fixed inset-0 bg-stage">
      <Stage
        slideIndex={state.slideIndex}
        content={frame.content}
        animation={frame.animation}
        view={state.view}
        zoom={state.zoom}
        pan={state.pan}
        onPanBy={(dx, dy) =>
          channelRef.current?.postMessage({ type: "pan-by", dx, dy })
        }
        durationMs={prefs.transitionDuration}
        easing={prefs.easing}
        playback={state.media}
        videoRef={videoRef}
      />
    </div>
  );
};
