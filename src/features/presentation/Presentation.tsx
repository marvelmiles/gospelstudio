import { useCallback, useEffect, useMemo, useRef } from "react";
import { createPortal } from "react-dom";
import { useMediaLibrary } from "../../hooks/useMediaLibrary";
import { useStore } from "../../store/useStore";
import { useAutoHideChrome } from "../../hooks/useAutoHideChrome";
import { useGoLive } from "../../hooks/useGoLive";
import { useAnnouncedGoLive } from "../../hooks/useAnnouncedGoLive";
import { presentLiveWindow } from "../../lib/liveWindow";
import { useWindowSize } from "usehooks-ts";
import { usePortalHost } from "../../hooks/usePortalHost";
import { useViewShortcuts } from "../../hooks/useViewShortcuts";
import { useTrackEventOnce } from "../../hooks/useTrackEventOnce";
import { useBlobUrl } from "../../lib/blobUrls";
import { CONTENT_KIND_LABEL } from "../../lib/contentKinds";
import type { VideoProgress } from "../../lib/media";
import type { PresentState } from "../../lib/presentChannel";
import { usePresentation } from "./usePresentation";
import { usePresentBroadcast } from "./lib/usePresentBroadcast";
import { useScriptureReadAloud } from "./lib/useScriptureReadAloud";
import { collectPresentAssets } from "./lib/presentAssets";
import {
  DECK_END_LABELS,
  stageTransportClassName,
  stageBackgroundStyle,
} from "./lib/stageBackground";
import { Stage } from "./Stage";
import { PresentationControls } from "./PresentationControls";
import { PresenterBar } from "./PresenterBar";
import { PresenterPip } from "./PresenterPip";
import { ZoomBadge } from "./ZoomBadge";
import { SendZoomButton } from "./SendZoomButton";
import { VideoSurface } from "../../components/media/VideoSurface";
import { AudioSurface } from "../../components/media/AudioSurface";
import { VideoTransportBar } from "../../components/media/VideoTransportBar";
import type { MediaSurfaceHandle } from "../../hooks/useMediaElementPlayback";

export const Presentation = () => {
  const pushToast = useStore((s) => s.pushToast);
  const { width } = useWindowSize();
  const mode = useStore((s) => s.presentationMode);
  const setPresentationMode = useStore((s) => s.setPresentationMode);
  const publishPresentedMedia = useStore((s) => s.publishPresentedMedia);
  const isLiveTarget = useStore((s) => Boolean(s.presentation?.live));
  const markPresentationLive = useStore((s) => s.markPresentationLive);
  const library = useMediaLibrary();
  const { isExtended, isLive, endLive } = useGoLive();
  const goLive = useAnnouncedGoLive(presentLiveWindow, "Presentation window");
  const isBroadcasting = isLive && isLiveTarget;

  const pipRef = useRef<HTMLDivElement>(null);
  const videoHost = usePortalHost();
  const hasAnnouncedDisplay = useRef(false);
  const trackVideoPlayback = useTrackEventOnce("Video Presented");

  const shortcutGate = useCallback(
    () =>
      mode === "stage" ||
      Boolean(pipRef.current?.contains(document.activeElement)),
    [mode],
  );

  const rootRef = useRef<HTMLDivElement>(null);
  const videoRef = useRef<MediaSurfaceHandle>(null);
  const presentation = usePresentation({
    rootRef,
    videoRef,
    shortcutGate,
    isLive: isBroadcasting,
  });
  const togglePopOut = useCallback(() => {
    if (mode === "pip") {
      setPresentationMode("stage");
      return;
    }
    if (document.fullscreenElement) void document.exitFullscreen?.();
    setPresentationMode("pip");
  }, [mode, setPresentationMode]);

  useViewShortcuts({
    onTogglePopOut: togglePopOut,
    onToggleFullscreen:
      mode === "stage" ? presentation.toggleFullscreen : undefined,
    isArmed: shortcutGate,
  });
  const chrome = useAutoHideChrome({ enabled: mode === "stage" });
  const { visible: isChromeVisible, onHoverChange } = chrome;

  const deck = presentation.deck;
  const readAloud = useScriptureReadAloud({
    isScripture: deck?.kind === "scripture",
    doc: presentation.doc,
    slideIndex: presentation.slideIndex,
    goTo: presentation.goTo,
  });

  const {
    isVideoSlide,
    mediaPlayback,
    videoSettings,
    getVideoTime,
    slideIndex,
    paused: isPaused,
    zoom,
    liveZoom,
    livePan,
    view,
  } = presentation;
  const videoRate = videoSettings?.playbackRate ?? 1;
  const { bgMap } = presentation;
  const presentAssets = useMemo(
    () => (deck ? collectPresentAssets(deck, bgMap, library) : undefined),
    [deck, bgMap, library],
  );

  const presentState: PresentState | null = useMemo(
    () =>
      deck
        ? {
            kind: deck.kind,
            id: deck.id,
            rev: deck.rev,
            doc: deck.doc,
            item: deck.item,
            slideIndex,
            paused: isPaused,
            zoom: liveZoom,
            pan: livePan,
            view,
            media: isVideoSlide ? mediaPlayback : undefined,
            assets: presentAssets,
          }
        : null,
    [
      deck,
      slideIndex,
      isPaused,
      liveZoom,
      livePan,
      view,
      isVideoSlide,
      mediaPlayback,
      presentAssets,
    ],
  );

  const { panBy, panLive } = presentation;
  usePresentBroadcast(
    isBroadcasting,
    presentState,
    {
      isActive: isVideoSlide,
      playing: mediaPlayback.playing,
      rate: videoRate,
      getTime: getVideoTime,
    },
    (dx, dy) => {
      panBy(dx, dy);
      panLive(dx, dy);
    },
  );

  useEffect(() => {
    if (isExtended && !hasAnnouncedDisplay.current) {
      hasAnnouncedDisplay.current = true;
      pushToast("External display detected. Tap Go Live to project.");
    }
  }, [isExtended, pushToast]);

  useEffect(() => {
    if (!isVideoSlide) {
      publishPresentedMedia(null);
      return;
    }
    publishPresentedMedia({
      playback: mediaPlayback,
      sync: {
        time: getVideoTime(),
        at: Date.now(),
        playing: mediaPlayback.playing,
        rate: videoRate,
      },
    });
  }, [
    isVideoSlide,
    mediaPlayback,
    videoRate,
    getVideoTime,
    publishPresentedMedia,
  ]);

  const backdropBlobUrl = useBlobUrl(
    presentation.frame?.backdrop?.type === "image"
      ? presentation.frame.backdrop.blobId
      : null,
  );

  if (!deck || !presentation.currentSlide || !presentation.frame) return null;

  const areControlsVisible =
    !presentation.prefs.autoHideControls || isChromeVisible;
  const isPresenterBarVisible =
    !presentation.prefs.autoHidePresenterBar || isChromeVisible;

  const handleGoLive = () => {
    if (isBroadcasting) {
      endLive();
      pushToast("Ended the live projection.");
      return;
    }
    void goLive().then((result) => {
      if (result.ok) markPresentationLive();
    });
  };

  const handleExit = () => {
    readAloud.speech.stop();
    presentation.exit();
  };

  const videoProgress: VideoProgress | undefined = isVideoSlide
    ? {
        time: presentation.videoTime,
        start: videoSettings?.trimStart ?? 0,
        end: videoSettings?.trimEnd ?? presentation.videoDuration,
      }
    : undefined;

  const currentLabel =
    presentation.currentSlide.kind === "text"
      ? presentation.currentSlide.slide.label
      : presentation.currentSlide.item.name;
  const notes =
    presentation.currentSlide.kind === "text"
      ? presentation.currentSlide.slide.notes
      : "";

  const presentedVideo =
    presentation.frame.content.kind === "video"
      ? presentation.frame.content.item
      : null;

  const videoLayer = presentedVideo
    ? createPortal(
        <VideoSurface
          ref={videoRef}
          item={presentedVideo}
          playback={mediaPlayback}
          forceMuted={isLive}
          onTimeUpdate={presentation.onVideoTime}
          onEnded={presentation.onVideoEnded}
          onPlaying={() => trackVideoPlayback(presentedVideo.id)}
          className="pointer-events-auto"
        />,
        videoHost,
      )
    : null;

  const audioLayer =
    presentation.audioItem && presentation.audioPlayback ? (
      <AudioSurface
        item={presentation.audioItem}
        settings={presentation.audioSettings ?? undefined}
        loop={presentation.prefs.loopAudio}
        playback={presentation.audioPlayback}
      />
    ) : null;

  if (mode === "pip") {
    return (
      <>
        {videoLayer}
        <PresenterPip
          title={deck.title}
          moduleName={CONTENT_KIND_LABEL[deck.kind]}
          currentLabel={currentLabel}
          notes={notes}
          frame={presentation.frame}
          slideIndex={slideIndex}
          total={presentation.slides.length}
          paused={presentation.playbackPaused}
          zoom={zoom}
          onResetZoom={presentation.resetZoom}
          hasUnsentZoom={presentation.hasUnsentZoom}
          onSendZoom={presentation.sendZoom}
          isLive={isBroadcasting}
          videoHost={videoHost}
          videoProgress={videoProgress}
          videoMuted={mediaPlayback.muted}
          onSeekVideo={presentation.seekVideoTo}
          onToggleVideoMuted={presentation.toggleVideoMuted}
          onRestartVideo={presentation.restartVideo}
          rootRef={pipRef}
          onPrev={() => presentation.go(-1)}
          onNext={() => presentation.go(1)}
          onTogglePause={presentation.togglePlayback}
          onOpenStage={togglePopOut}
          onGoLive={handleGoLive}
          onStopLive={() => {
            endLive();
            pushToast("Ended the live projection.");
          }}
          onExit={handleExit}
        />
        {audioLayer}
      </>
    );
  }

  return (
    <>
      {videoLayer}
      <div
        ref={rootRef}
        style={stageBackgroundStyle(
          presentation.frame.backdrop,
          backdropBlobUrl,
        )}
        className="fixed inset-0 z-150 bg-stage bg-cover bg-center"
      >
        <Stage
          slideIndex={slideIndex}
          content={presentation.frame.content}
          animation={presentation.frame.animation}
          view={isBroadcasting ? "normal" : view}
          zoom={zoom}
          pan={presentation.pan}
          onPanBy={presentation.panBy}
          durationMs={presentation.prefs.transitionDuration}
          easing={presentation.prefs.easing}
          videoHost={videoHost}
        />

        <ZoomBadge zoom={zoom} />
        {presentation.hasUnsentZoom && (
          <SendZoomButton onSend={presentation.sendZoom} />
        )}

        <PresentationControls
          paused={presentation.playbackPaused}
          view={view}
          zoom={zoom}
          showInfo={presentation.showInfo}
          isFullscreen={presentation.isFullscreen}
          visible={areControlsVisible}
          isExternal={isExtended}
          isLive={isBroadcasting}
          canRead={readAloud.canRead}
          reading={readAloud.isReading}
          onToggleRead={readAloud.toggleReadAloud}
          onHoverChange={onHoverChange}
          onGoLive={handleGoLive}
          onShrinkToPip={togglePopOut}
          onTogglePause={presentation.togglePlayback}
          onSetView={presentation.setViewMode}
          onZoomIn={presentation.zoomIn}
          onZoomOut={presentation.zoomOut}
          onResetZoom={presentation.resetZoom}
          onToggleInfo={presentation.toggleInfo}
          onToggleFullscreen={presentation.toggleFullscreen}
          onExit={handleExit}
        />

        {isVideoSlide && (
          <VideoTransportBar
            playing={mediaPlayback.playing}
            muted={mediaPlayback.muted}
            volume={mediaPlayback.volume}
            time={presentation.videoTime}
            start={videoSettings?.trimStart ?? 0}
            end={videoSettings?.trimEnd ?? presentation.videoDuration}
            visible={areControlsVisible}
            onHoverChange={onHoverChange}
            compact={width < 560}
            onTogglePlaying={presentation.toggleVideoPlaying}
            onToggleMuted={presentation.toggleVideoMuted}
            onVolume={presentation.setVideoVolume}
            onSeek={presentation.seekVideoTo}
            onRestart={presentation.restartVideo}
            className={stageTransportClassName}
          />
        )}

        {presentation.showInfo && (
          <PresenterBar
            title={deck.title}
            currentLabel={currentLabel}
            notes={notes}
            nextFrame={presentation.nextFrame}
            endLabel={DECK_END_LABELS[deck.kind] || "End"}
            slideIndex={slideIndex}
            total={presentation.slides.length}
            elapsed={presentation.elapsed}
            paused={isPaused}
            videoProgress={videoProgress}
            visible={isPresenterBarVisible}
            onHoverChange={onHoverChange}
            onPrev={() => presentation.go(-1)}
            onNext={() => presentation.go(1)}
          />
        )}
      </div>
      {audioLayer}
    </>
  );
};
