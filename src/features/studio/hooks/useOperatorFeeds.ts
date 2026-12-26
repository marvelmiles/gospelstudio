import { useMemo } from "react";
import { useCameraStore } from "../store/cameraStore";
import type { SourceFeeds } from "../lib/outputStreams";

export const useOperatorFeeds = (): SourceFeeds => {
  const sources = useCameraStore((state) => state.sources);
  return useMemo(() => {
    const entries = Object.entries(sources);
    return {
      streams: Object.fromEntries(
        entries.map(([sourceId, source]) => [sourceId, source.stream]),
      ),
      viewAspects: Object.fromEntries(
        entries.map(([sourceId, source]) => [sourceId, source.viewAspect]),
      ),
    };
  }, [sources]);
};
