import { create } from "zustand";
import type { Guide } from "../lib/snapping";

export type SidebarView = "items" | "add" | "scene" | "slides";

interface EditorStoreState {
  selectedLayerId: string | null;
  guides: Guide[];
  isStudioOpen: boolean;
  sidebarView: SidebarView;
  /** The passage or manuscript whose slides the sidebar lists. */
  slidesLayerId: string | null;
  /** The item whose words are being edited in its own frame on the Preview. */
  textEditLayerId: string | null;
  /** Counts up each time a menu opens something in the sidebar, so a small screen scrolls to it. */
  sidebarRevealRequest: number;
}

export const useEditorStore = create<EditorStoreState>()(() => ({
  selectedLayerId: null,
  guides: [],
  isStudioOpen: false,
  sidebarView: "items",
  slidesLayerId: null,
  textEditLayerId: null,
  sidebarRevealRequest: 0,
}));

/* A list of slides stays open while items on the Preview are clicked. Only its back arrow, or opening something else, closes it. */
const viewAfterSelecting = (view: SidebarView): SidebarView =>
  view === "slides" ? view : "items";

const NO_GUIDES: Guide[] = [];

export const selectLayer = (layerId: string | null): void =>
  useEditorStore.setState((state) =>
    state.selectedLayerId === layerId
      ? state
      : layerId
        ? {
            selectedLayerId: layerId,
            sidebarView: viewAfterSelecting(state.sidebarView),
            textEditLayerId: state.textEditLayerId === layerId ? layerId : null,
          }
        : { selectedLayerId: null, textEditLayerId: null },
  );

export const showSidebarView = (sidebarView: SidebarView): void =>
  useEditorStore.setState({
    sidebarView,
    selectedLayerId: null,
    textEditLayerId: null,
  });

export const showItemSlides = (layerId: string): void =>
  useEditorStore.setState((state) => ({
    sidebarView: "slides",
    slidesLayerId: layerId,
    selectedLayerId: null,
    textEditLayerId: null,
    sidebarRevealRequest: state.sidebarRevealRequest + 1,
  }));

/* Leaves the selection alone, so the sidebar goes on to the selected item or the list of items. */
export const hideItemSlides = (): void =>
  useEditorStore.setState({ sidebarView: "items" });

/* Selects the item and makes its frame on the Preview a place to type in. */
export const startTextEdit = (layerId: string): void =>
  useEditorStore.setState({
    sidebarView: "items",
    selectedLayerId: layerId,
    textEditLayerId: layerId,
  });

export const finishTextEdit = (): void =>
  useEditorStore.setState({ textEditLayerId: null });

export const showGuides = (guides: Guide[]): void =>
  useEditorStore.setState((state) =>
    guides.length === 0 && state.guides.length === 0
      ? state
      : { guides: guides.length ? guides : NO_GUIDES },
  );

export const clearGuides = (): void => showGuides(NO_GUIDES);

export const setStudioOpen = (isStudioOpen: boolean): void =>
  useEditorStore.setState({ isStudioOpen });
