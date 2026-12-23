import { now } from "../../../lib/id";
import type { ImportedProduction } from "../../../lib/schema";
import {
  CAMERA_FIT_REVISION,
  type Layer,
  type LayerType,
} from "../types/layer";
import type { MediaSource } from "../types/mediaSource";
import type { Production } from "../types/production";
import type { Scene, SceneLayout } from "../types/scene";
import { validOffset } from "./contentOffset";
import { LAYER_NAMES, createLayer } from "./layerDefaults";
import {
  DEFAULT_SCENE_BACKGROUND,
  defaultProductionSettings,
} from "./productionFactory";
import { DEFAULT_SCENE_TRANSITION } from "./sceneTransitions";
import { storedFillsFrame } from "./storedFill";

interface StoredLayer {
  type: unknown;
}

const LAYER_TYPES = new Set<string>(Object.keys(LAYER_NAMES));

const isKnownType = (type: unknown): type is LayerType =>
  typeof type === "string" && LAYER_TYPES.has(type);

const isPlainObject = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);

/* Camera layers now fill their box, and the phone shows the camera operator that same crop. Stored ones move to filling once; a fit chosen after that is kept. */
const isOlderCameraLayer = (type: LayerType, stored: StoredLayer): boolean =>
  type === "camera" &&
  (stored as { fitRevision?: unknown }).fitRevision !== CAMERA_FIT_REVISION;

const completeLayer = (type: LayerType, stored: StoredLayer): Layer => {
  const defaults: Record<string, unknown> = { ...createLayer(type) };
  const completed: Record<string, unknown> = { ...defaults, ...stored };
  if (isOlderCameraLayer(type, stored)) {
    completed.fit = "cover";
    completed.fitRevision = CAMERA_FIT_REVISION;
  }
  if ("fillFrame" in defaults && !("fillFrame" in stored))
    completed.fillFrame = storedFillsFrame(type, stored);
  for (const [key, fallback] of Object.entries(defaults)) {
    const value = completed[key];
    if (isPlainObject(fallback) && isPlainObject(value) && value !== fallback)
      completed[key] = { ...fallback, ...value };
  }
  return completed as unknown as Layer;
};

/* Stored layers are completed with today's defaults, one level deep, so a field added later never reaches a renderer as undefined. */
export const normalizeLayers = (layers: readonly StoredLayer[]): Layer[] =>
  layers.flatMap((layer) =>
    isKnownType(layer.type) ? [completeLayer(layer.type, layer)] : [],
  );

const normalizeSource = (source: MediaSource): MediaSource =>
  source.type === "remote"
    ? { ...source, muted: source.muted === true }
    : source;

export const normalizeProduction = (production: Production): Production => ({
  ...production,
  sources: production.sources.map(normalizeSource),
  settings: { ...defaultProductionSettings(), ...production.settings },
  scenes: production.scenes.map((scene) => ({
    ...scene,
    layers: normalizeLayers(scene.layers),
  })),
  program: production.program
    ? {
        ...production.program,
        breakdownText: production.program.breakdownText ?? true,
        layers: normalizeLayers(production.program.layers),
        contentOffset: validOffset(production.program.contentOffset),
      }
    : null,
});

export const normalizeLayout = (layout: SceneLayout): SceneLayout => ({
  ...layout,
  layers: normalizeLayers(layout.layers),
});

export const normalizeImportedProduction = (
  entry: ImportedProduction,
): Production => {
  const createdAt = entry.createdAt || now();
  const scenes: Scene[] = entry.scenes.map((scene) => ({
    id: scene.id,
    name: scene.name,
    layers: normalizeLayers(scene.layers),
    transition: scene.transition ?? { ...DEFAULT_SCENE_TRANSITION },
    background: scene.background ?? DEFAULT_SCENE_BACKGROUND,
    createdAt: scene.createdAt || createdAt,
    updatedAt: scene.updatedAt || createdAt,
  }));
  const hasPreviewScene = scenes.some(
    (scene) => scene.id === entry.previewSceneId,
  );
  return normalizeProduction({
    id: entry.id,
    name: entry.name,
    scenes,
    sources: entry.sources,
    previewSceneId:
      hasPreviewScene && entry.previewSceneId
        ? entry.previewSceneId
        : scenes[0].id,
    program: null,
    settings: { ...defaultProductionSettings(), ...entry.settings },
    createdAt,
    updatedAt: entry.updatedAt || createdAt,
  });
};
