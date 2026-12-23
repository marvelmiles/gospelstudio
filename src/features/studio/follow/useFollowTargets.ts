import { useMemo } from "react";
import type { Scene } from "../types/scene";
import { useEditorStore } from "../store/editorStore";
import { useFollowStore } from "./followStore";
import {
  activeFollowTarget,
  followTargets,
  type FollowTarget,
} from "./lib/followTargets";

interface FollowTargets {
  targets: FollowTarget[];
  active: FollowTarget | null;
}

export const useFollowTargets = (scene: Scene | null): FollowTargets => {
  const selectedLayerId = useEditorStore((state) => state.selectedLayerId);
  const chosenLayerId = useFollowStore((state) => state.chosenLayerId);
  const layers = scene?.layers;
  return useMemo(() => {
    const targets = followTargets(layers ?? []);
    return {
      targets,
      active: activeFollowTarget(layers ?? [], targets, {
        selectedLayerId,
        chosenLayerId,
      }),
    };
  }, [layers, selectedLayerId, chosenLayerId]);
};
