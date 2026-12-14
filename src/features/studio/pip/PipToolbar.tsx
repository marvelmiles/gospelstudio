import type { ReactNode } from "react";
import { SquarePen, X } from "lucide-react";
import { MiniButton } from "@/components/shared/MiniButton";
import type { Layer } from "../types/layer";
import { ZoomControls } from "../canvas/ZoomControls";
import { zoomSceneItem } from "../store/itemActions";
import { useItemOpeners } from "../hooks/useItemOpeners";
import { closeItemPip } from "./pipStore";

interface PipToolbarProps {
  layer: Layer;
  children: ReactNode;
}

export const PipToolbar = ({ layer, children }: PipToolbarProps) => {
  const { openEditor } = useItemOpeners();

  return (
    <div className="flex flex-wrap items-center gap-1.25 border-t border-border px-2.25 py-2">
      {children}
      <ZoomControls
        layer={layer}
        onStep={(step) => zoomSceneItem(layer, step)}
      />
      <MiniButton
        icon={SquarePen}
        title="Open its editor"
        onClick={() => openEditor(layer.id)}
      />
      <MiniButton
        icon={X}
        title="Close this window (Esc)"
        onClick={() => closeItemPip(layer.id)}
      />
    </div>
  );
};
