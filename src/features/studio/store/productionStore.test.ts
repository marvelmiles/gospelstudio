import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createLayer } from "../lib/layerDefaults";
import { createProduction, createScene } from "../lib/productionFactory";
import {
  INITIAL_PRODUCTION_STATE,
  cancelScheduledSave,
  editPreviewLayers,
  editProduction,
  redo,
  undo,
  useProductionStore,
} from "./productionStore";

const previewLayerNames = (): string[] => {
  const production = useProductionStore.getState().production;
  const scene = production?.scenes.find(
    (entry) => entry.id === production.previewSceneId,
  );
  return scene?.layers.map((layer) => layer.name) ?? [];
};

const rename = (name: string, coalesceKey?: string) =>
  editPreviewLayers((layers) => layers.map((layer) => ({ ...layer, name })), {
    coalesceKey,
  });

describe("production history", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.stubGlobal("window", globalThis);
    const production = createProduction("Test", [
      createScene("Scene 1", [createLayer("text", { name: "Start" })]),
    ]);
    useProductionStore.setState({
      ...INITIAL_PRODUCTION_STATE,
      status: "ready",
      production,
    });
  });

  afterEach(() => {
    cancelScheduledSave();
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  it("undoes and redoes an edit", () => {
    rename("Changed");
    expect(previewLayerNames()).toEqual(["Changed"]);

    undo();
    expect(previewLayerNames()).toEqual(["Start"]);

    redo();
    expect(previewLayerNames()).toEqual(["Changed"]);
  });

  it("folds quick edits to the same field into one undo step", () => {
    rename("A", "name");
    rename("AB", "name");
    rename("ABC", "name");

    expect(useProductionStore.getState().past).toHaveLength(1);
    undo();
    expect(previewLayerNames()).toEqual(["Start"]);
  });

  it("forgets the redo steps once something new is changed", () => {
    rename("First");
    undo();
    rename("Second");

    expect(useProductionStore.getState().future).toHaveLength(0);
  });

  it("marks the production as needing a save after an edit", () => {
    rename("Changed");
    expect(useProductionStore.getState().saveState).toBe("unsaved");
  });

  it("takes back a change made outside the production with its edit", () => {
    let library = "chains";
    const outside = {
      undo: () => {
        library = "fetters";
      },
      redo: () => {
        library = "chains";
      },
    };
    editPreviewLayers(
      (layers) => layers.map((layer) => ({ ...layer, name: "Fixed" })),
      { outside },
    );

    undo();
    expect(previewLayerNames()).toEqual(["Start"]);
    expect(library).toBe("fetters");

    redo();
    expect(previewLayerNames()).toEqual(["Fixed"]);
    expect(library).toBe("chains");
  });

  it("records a change made only outside the production", () => {
    let library = "chains";
    editProduction((production) => production, {
      outside: {
        undo: () => {
          library = "fetters";
        },
        redo: () => {
          library = "chains";
        },
      },
    });

    expect(useProductionStore.getState().past).toHaveLength(1);
    undo();
    expect(library).toBe("fetters");
    expect(previewLayerNames()).toEqual(["Start"]);
  });

  it("folds quick outside changes into one step, from the first to the last", () => {
    let live = 100;
    const zoomTo = (from: number, to: number) => {
      live = to;
      editPreviewLayers(
        (layers) => layers.map((layer) => ({ ...layer, zoom: to })),
        {
          coalesceKey: "zoom",
          outside: {
            undo: () => {
              live = from;
            },
            redo: () => {
              live = to;
            },
          },
        },
      );
    };
    zoomTo(100, 110);
    zoomTo(110, 120);

    expect(useProductionStore.getState().past).toHaveLength(1);
    undo();
    expect(live).toBe(100);
    redo();
    expect(live).toBe(120);
  });
});
