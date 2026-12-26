import { createContext, useContext } from "react";
import { EMPTY_FEEDS, type SourceFeeds } from "../lib/outputStreams";

export type RenderSurface = "editor" | "monitor" | "preview" | "output";

export const RenderSurfaceContext = createContext<RenderSurface>("monitor");

export const SourceFeedsContext = createContext<SourceFeeds>(EMPTY_FEEDS);

export const StageScaleContext = createContext(1);

/* What the snapshot on this stage was taken with, or null where the production's own setting applies. */
export const TextBreakdownContext = createContext<boolean | null>(null);

export const useRenderSurface = (): RenderSurface =>
  useContext(RenderSurfaceContext);

export const useSourceStream = (
  sourceId: string | null,
): MediaStream | null => {
  const { streams } = useContext(SourceFeedsContext);
  return sourceId ? (streams[sourceId] ?? null) : null;
};

export const useSourceViewAspect = (sourceId: string | null): number | null => {
  const { viewAspects } = useContext(SourceFeedsContext);
  return sourceId ? (viewAspects[sourceId] ?? null) : null;
};

export const useStageScale = (): number => useContext(StageScaleContext);
