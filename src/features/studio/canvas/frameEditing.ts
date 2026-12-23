import { useEffect } from "react";
import { create } from "zustand";

/* Marks controls, like the header's Undo and Redo, that work on the words being typed without ending the typing. */
export const KEEPS_TEXT_EDITING_ATTRIBUTE = "data-keeps-text-editing";

export interface FrameUndo {
  canUndo: boolean;
  canRedo: boolean;
  undo: () => void;
  redo: () => void;
}

export interface FrameDraft {
  /* True while the words typed in the frame differ from the scene. */
  changed: boolean;
  /* Puts the typed words into the scene now, as GO LIVE does before it sends the scene. */
  save: () => void;
}

interface FrameEditingState {
  undo: FrameUndo | null;
  draft: FrameDraft | null;
}

export const useFrameEditingStore = create<FrameEditingState>()(() => ({
  undo: null,
  draft: null,
}));

/* While words are typed in a frame, Undo and Redo step through them and not the production. */
export const useOfferFrameUndo = ({
  canUndo,
  canRedo,
  undo,
  redo,
}: FrameUndo): void => {
  useEffect(() => {
    useFrameEditingStore.setState({ undo: { canUndo, canRedo, undo, redo } });
  }, [canUndo, canRedo, undo, redo]);
  useEffect(() => () => useFrameEditingStore.setState({ undo: null }), []);
};

export const useOfferFrameDraft = ({ changed, save }: FrameDraft): void => {
  useEffect(() => {
    useFrameEditingStore.setState({ draft: { changed, save } });
  }, [changed, save]);
  useEffect(() => () => useFrameEditingStore.setState({ draft: null }), []);
};

/* Saves words still being typed, so they go out with the scene. */
export const saveFrameDraft = (): void =>
  useFrameEditingStore.getState().draft?.save();
