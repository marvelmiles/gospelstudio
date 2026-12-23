import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createLayer } from "../lib/layerDefaults";
import {
  createProduction,
  createScene,
  takeProgramSnapshot,
} from "../lib/productionFactory";
import {
  INITIAL_PRODUCTION_STATE,
  cancelScheduledSave,
  resetHistory,
  undo,
  useProductionStore,
} from "../store/productionStore";
import type { ManuscriptLayer } from "../types/layer";
import { selectLayer, useEditorStore } from "../store/editorStore";
import {
  changeDeckInPreview,
  changeDeckLive,
  prepareDeckPage,
} from "./followActions";
import { showsSameDeck } from "./lib/deckSync";

const sermon = createLayer("manuscript", { manuscriptId: "sermon" });
const heading = createLayer("text", { name: "Heading" });

const production = () => {
  const current = useProductionStore.getState().production;
  if (!current) throw new Error("No production is open");
  return current;
};

const inPreview = () => production().scenes[0].layers;
const onAir = () => production().program?.layers ?? [];
const deckIn = (layers: ReturnType<typeof inPreview>) =>
  layers.find((layer) => layer.id === sermon.id) as ManuscriptLayer;

describe("changing what a passage or manuscript item shows", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.stubGlobal("window", globalThis);
    const scene = createScene("Sermon", [sermon, heading]);
    useProductionStore.setState({
      ...INITIAL_PRODUCTION_STATE,
      status: "ready",
      production: {
        ...createProduction("Test", [scene]),
        program: takeProgramSnapshot(scene),
      },
    });
  });

  afterEach(() => {
    cancelScheduledSave();
    resetHistory();
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  it("keeps a preview change off the live screen", () => {
    changeDeckInPreview(sermon.id, { manuscriptId: "hymn" });

    expect(deckIn(inPreview()).manuscriptId).toBe("hymn");
    expect(deckIn(onAir()).manuscriptId).toBe("sermon");
    expect(showsSameDeck(deckIn(inPreview()), deckIn(onAir()))).toBe(false);
  });

  it("prepares a picked slide in the preview and selects its item", () => {
    selectLayer(null);
    prepareDeckPage(deckIn(inPreview()), { slideIndex: 2, part: 0 });

    expect(deckIn(inPreview()).slideIndex).toBe(2);
    expect(deckIn(onAir()).slideIndex).toBe(0);
    expect(useEditorStore.getState().selectedLayerId).toBe(sermon.id);
  });

  it("sends only that item live, and leaves other changes waiting", () => {
    const { scenes, ...rest } = production();
    useProductionStore.setState({
      production: {
        ...rest,
        scenes: scenes.map((scene) => ({
          ...scene,
          layers: scene.layers.map((layer) =>
            layer.id === heading.id ? { ...layer, name: "Half done" } : layer,
          ),
        })),
      },
    });
    changeDeckLive(sermon.id, { manuscriptId: "hymn", slideIndex: 2 });

    expect(deckIn(onAir())).toMatchObject({
      manuscriptId: "hymn",
      slideIndex: 2,
    });
    expect(onAir().find((layer) => layer.id === heading.id)?.name).toBe(
      "Heading",
    );
  });

  it("sends the whole content when the preview had already moved on", () => {
    changeDeckInPreview(sermon.id, { manuscriptId: "hymn" });
    changeDeckLive(sermon.id, { slideIndex: 3, part: 0 });

    expect(deckIn(onAir())).toMatchObject({
      manuscriptId: "hymn",
      slideIndex: 3,
    });
  });

  it("can be undone in the scene", () => {
    changeDeckLive(sermon.id, { manuscriptId: "hymn" });
    undo();

    expect(deckIn(inPreview()).manuscriptId).toBe("sermon");
  });
});
