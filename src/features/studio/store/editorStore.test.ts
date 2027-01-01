import { beforeEach, describe, expect, it } from "vitest";
import {
  hideItemSlides,
  selectLayer,
  showItemSlides,
  showSidebarView,
  useEditorStore,
} from "./editorStore";

const view = () => useEditorStore.getState().sidebarView;

describe("the list of slides in the sidebar", () => {
  beforeEach(() => {
    showSidebarView("items");
    showItemSlides("sermon");
  });

  it("stays open while items and empty space on the Preview are clicked", () => {
    for (const clicked of ["sermon", "camera", null]) {
      selectLayer(clicked);
      expect(view()).toBe("slides");
      expect(useEditorStore.getState().slidesLayerId).toBe("sermon");
    }
  });

  it("closes from its back arrow and keeps the selection", () => {
    selectLayer("camera");
    hideItemSlides();
    expect(view()).toBe("items");
    expect(useEditorStore.getState().selectedLayerId).toBe("camera");
  });

  it("does not keep other views open when an item is selected", () => {
    showSidebarView("add");
    selectLayer("camera");
    expect(view()).toBe("items");
  });
});
