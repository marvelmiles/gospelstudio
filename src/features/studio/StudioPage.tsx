import { useEffect, useRef } from "react";
import { useMediaQuery } from "usehooks-ts";
import { usePageMeta } from "../../hooks/usePageMeta";
import { useTrackEventWhen } from "../../hooks/useTrackEventOnce";
import { cn } from "../../lib/utils";
import { LoadingArea } from "@/components/shared/LoadingArea";
import { ProductionHeader } from "./header/ProductionHeader";
import { PreviewMonitor } from "./canvas/PreviewMonitor";
import { LivePanel } from "./program/LivePanel";
import { FollowBar } from "./follow/FollowBar";
import { StudioSidebar } from "./sidebar/StudioSidebar";
import { SourceStreamsContext } from "./render/renderSurface";
import { useOperatorStreams } from "./hooks/useOperatorStreams";
import { useStudioShortcuts } from "./hooks/useStudioShortcuts";
import { useProductionSession } from "./hooks/useProductionSession";
import { useProductionStore } from "./store/productionStore";
import { setStudioOpen, useEditorStore } from "./store/editorStore";

const WIDE_LAYOUT_QUERY = "(min-width: 75.25rem)";

const useStudioSession = (): void => {
  useProductionSession();
  useEffect(() => {
    setStudioOpen(true);
    return () => setStudioOpen(false);
  }, []);
};

export const StudioPage = () => {
  usePageMeta("studio");
  useStudioSession();
  useStudioShortcuts();
  const isReady = useProductionStore(
    (state) => state.status === "ready" && state.production !== null,
  );
  useTrackEventWhen("Studio Opened", isReady);
  const streams = useOperatorStreams();
  const isWide = useMediaQuery(WIDE_LAYOUT_QUERY);

  if (!isReady) return <LoadingArea />;

  return (
    <SourceStreamsContext.Provider value={streams}>
      <div className="flex h-full min-h-0 flex-col">
        <ProductionHeader />
        {isWide ? <WideLayout /> : <CompactLayout />}
      </div>
    </SourceStreamsContext.Provider>
  );
};

const SidebarCard = ({ className }: { className?: string }) => {
  const cardRef = useRef<HTMLDivElement>(null);
  const revealRequest = useEditorStore((state) => state.sidebarRevealRequest);

  /* On a small screen the sidebar sits below everything, so a menu that opens something in it scrolls it into sight. */
  useEffect(() => {
    if (revealRequest > 0)
      cardRef.current?.scrollIntoView({ block: "nearest", behavior: "smooth" });
  }, [revealRequest]);

  return (
    <div
      ref={cardRef}
      className={cn(
        "flex min-h-0 flex-col rounded-2xl border border-border bg-secondary/55 p-3",
        className,
      )}
    >
      <StudioSidebar />
    </div>
  );
};

const WideLayout = () => (
  <div className="grid min-h-0 flex-1 grid-cols-[17.5rem_minmax(0,1fr)_clamp(18.75rem,26%,28rem)] gap-4 p-3 laptop:px-4">
    <SidebarCard />
    {/* The Preview takes the room it can fill at its width; the search bar gets the rest, to show more of each verse and slide. */}
    <div className="@container flex min-h-0 min-w-0 flex-col gap-3">
      <PreviewMonitor
        className="max-h-[calc(100cqw*9/16+2.5rem)] min-h-0 flex-[1000_1_0%]"
        fitHeight
      />
      <FollowBar className="max-h-[24rem] flex-[1_0_auto]" />
    </div>
    <LivePanel />
  </div>
);

const CompactLayout = () => (
  <div className="min-h-0 flex-1 overflow-y-auto p-3">
    <div className="grid gap-3 md:grid-cols-[minmax(0,1fr)_minmax(16.25rem,38%)]">
      <div className="flex min-w-0 flex-col gap-3">
        <PreviewMonitor />
        <FollowBar />
      </div>
      <LivePanel />
    </div>
    <SidebarCard className="mt-3" />
  </div>
);
