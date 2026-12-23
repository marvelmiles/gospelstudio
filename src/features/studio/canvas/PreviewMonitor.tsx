import { cn } from "../../../lib/utils";
import { usePreviewScene } from "../store/productionStore";
import { MonitorFrame } from "../program/MonitorFrame";
import { useEditorStore } from "../store/editorStore";
import { stepItemZoom } from "../store/zoomActions";
import { ProductionCanvas } from "./ProductionCanvas";
import { ZoomControls } from "./ZoomControls";

interface PreviewMonitorProps {
  className?: string;
  fitHeight?: boolean;
}

export const PreviewMonitor = ({
  className,
  fitHeight = false,
}: PreviewMonitorProps) => {
  const scene = usePreviewScene();
  const selectedLayerId = useEditorStore((state) => state.selectedLayerId);
  const selected = scene?.layers.find((layer) => layer.id === selectedLayerId);

  return (
    <div
      className={cn(
        fitHeight && "@container-size grid min-h-0 place-items-center",
        className,
      )}
    >
      <MonitorFrame
        label="Preview"
        description="What you are preparing"
        sceneName={scene?.name}
        actions={
          selected && (
            <ZoomControls
              layer={selected}
              onStep={(step) => stepItemZoom(selected, step)}
            />
          )
        }
        className={cn(
          "w-full",
          fitHeight && "w-[min(100cqw,calc((100cqh-2.5rem)*16/9))]",
        )}
      >
        <ProductionCanvas />
      </MonitorFrame>
    </div>
  );
};
