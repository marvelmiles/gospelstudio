import { PictureInPicture2, SquarePen, Type } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { Layer } from "../types/layer";
import { isDeckLayer } from "../lib/deckContent";
import { hasEditableText, hasItemEditor, hasItemPip } from "../lib/itemEditing";
import { useItemOpeners } from "../hooks/useItemOpeners";

export const ItemEditorActions = ({ layer }: { layer: Layer }) => {
  const { openEditor, openPip, editText } = useItemOpeners();
  if (!hasItemEditor(layer)) return null;

  return (
    <div className="flex flex-wrap gap-2">
      {isDeckLayer(layer) && hasEditableText(layer) && (
        <Button
          size="sm"
          variant="secondary"
          onClick={() => editText(layer.id)}
          title="Type straight into its frame on the Preview. Fixed words also change in your library"
        >
          <Type />
          Edit text
        </Button>
      )}
      <Button
        size="sm"
        variant="secondary"
        onClick={() => openEditor(layer.id)}
        title="Changes made in the editor only apply to this production"
      >
        <SquarePen />
        Open editor
      </Button>
      {hasItemPip(layer) && (
        <Button
          size="sm"
          variant="secondary"
          onClick={() => openPip(layer.id)}
          title="A small floating window to step through it from anywhere"
        >
          <PictureInPicture2 />
          Open PiP
        </Button>
      )}
    </div>
  );
};
