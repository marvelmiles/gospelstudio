import type { DeckLayer, Layer } from "../../types/layer";
import { isDeckLayer } from "../../lib/deckContent";
import { linkGroupOf } from "../../lib/linkedItems";

/* Marks the target menu, so the search bar knows focus moving into it has not left the search. */
export const FOLLOW_TARGET_MENU_ATTRIBUTE = "data-follow-target-menu";

export interface FollowTarget {
  layer: DeckLayer;
  label: string;
}

const TARGET_LABELS: Record<DeckLayer["type"], string> = {
  bible: "Passage",
  manuscript: "Manuscript",
};

const TARGET_ORDER = Object.keys(TARGET_LABELS);

/* Clones show the same words, so a linked group is one target. */
const oneOfEachGroup = (layers: DeckLayer[]): DeckLayer[] => {
  const seen = new Set<string>();
  return layers.filter((layer) => {
    const group = linkGroupOf(layer);
    if (seen.has(group)) return false;
    seen.add(group);
    return true;
  });
};

export const followTargets = (layers: Layer[]): FollowTarget[] => {
  const decks = oneOfEachGroup(layers.filter(isDeckLayer));
  const countOf = (type: DeckLayer["type"]): number =>
    decks.filter((layer) => layer.type === type).length;
  return [...decks]
    .sort((a, b) => TARGET_ORDER.indexOf(a.type) - TARGET_ORDER.indexOf(b.type))
    .map((layer) => ({
      layer,
      label: countOf(layer.type) > 1 ? layer.name : TARGET_LABELS[layer.type],
    }));
};

interface TargetChoice {
  selectedLayerId: string | null;
  chosenLayerId: string | null;
}

/* The selected item wins, then the target chosen last, then whatever the scene shows. */
export const activeFollowTarget = (
  layers: Layer[],
  targets: FollowTarget[],
  { selectedLayerId, chosenLayerId }: TargetChoice,
): FollowTarget | null => {
  const targetHolding = (layerId: string | null): FollowTarget | undefined => {
    const wanted = layers.find((layer) => layer.id === layerId);
    return (
      wanted &&
      targets.find(
        ({ layer }) =>
          layer.type === wanted.type &&
          linkGroupOf(layer) === linkGroupOf(wanted),
      )
    );
  };
  return (
    targetHolding(selectedLayerId) ??
    targetHolding(chosenLayerId) ??
    targets.find(({ layer }) => layer.visible) ??
    targets[0] ??
    null
  );
};

export const nextFollowTarget = (
  targets: FollowTarget[],
  current: FollowTarget,
): FollowTarget =>
  targets[(targets.indexOf(current) + 1) % targets.length] ?? current;
