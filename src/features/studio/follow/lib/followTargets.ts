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

/* Only items shown in the scene can be followed. A hidden one leaves the bar until it is shown again. */
export const followTargets = (layers: Layer[]): FollowTarget[] => {
  const decks = oneOfEachGroup(
    layers.filter(isDeckLayer).filter((layer) => layer.visible),
  );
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

/* The selected item wins, then the target chosen last, then the first one offered. */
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
    targets[0] ??
    null
  );
};

interface SlideKeysChoice extends TargetChoice {
  /** The item whose slides the sidebar lists. */
  listedLayerId: string | null;
}

/* The passage or manuscript the slide keys move. An open list of slides always answers them, whatever is clicked on the Preview. Otherwise it is the selected item, and one of another kind keeps the keys for itself. With nothing selected, it is the one the follow bar shows. */
export const slideKeysTarget = (
  layers: Layer[],
  { selectedLayerId, listedLayerId, chosenLayerId }: SlideKeysChoice,
): DeckLayer | undefined => {
  const listed = layers.find((layer) => layer.id === listedLayerId);
  if (listed && isDeckLayer(listed)) return listed;
  const selected = layers.find((layer) => layer.id === selectedLayerId);
  if (selected) return isDeckLayer(selected) ? selected : undefined;
  return activeFollowTarget(layers, followTargets(layers), {
    selectedLayerId: null,
    chosenLayerId,
  })?.layer;
};

export const nextFollowTarget = (
  targets: FollowTarget[],
  current: FollowTarget,
): FollowTarget =>
  targets[(targets.indexOf(current) + 1) % targets.length] ?? current;
