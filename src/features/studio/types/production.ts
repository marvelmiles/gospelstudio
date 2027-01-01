import type { Layer, Position } from "./layer";
import type { MediaSource } from "./mediaSource";
import type { Scene, SceneTransition } from "./scene";

export interface ProductionSettings {
  snapToGuides: boolean;
  defaultTransition: SceneTransition;
  autoUpdateScene: boolean;
  breakdownText: boolean;
  /* Words fixed in a passage or manuscript on the Preview also change in the one in the library. */
  syncWordFixes: boolean;
  /* The left and right arrows and the Ctrl shortcuts move the slides of the passage or manuscript in the scene. */
  slideKeys: boolean;
}

export interface ProgramSnapshot {
  sceneId: string;
  sceneName: string;
  layers: Layer[];
  background: string;
  transition: SceneTransition;
  breakdownText: boolean;
  takenAt: string;
  /* How far everything but the backgrounds has been dragged on the Live screen, in canvas pixels. */
  contentOffset?: Position;
}

export interface Production {
  id: string;
  name: string;
  scenes: Scene[];
  sources: MediaSource[];
  previewSceneId: string;
  program: ProgramSnapshot | null;
  settings: ProductionSettings;
  createdAt: string;
  updatedAt: string;
  /* Survives "Reset App to Defaults". */
  keepOnReset?: boolean;
}

export interface ProductionSummary {
  id: string;
  name: string;
  sceneCount: number;
  updatedAt: string;
  keepOnReset?: boolean;
}
