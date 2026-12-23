import { Send } from "lucide-react";
import { Button } from "@/components/ui/button";

/* Stays on screen while the big screen still shows the old zoom or position, since the stage controls hide by themselves. */
export const SendZoomButton = ({ onSend }: { onSend: () => void }) => (
  <div
    role="status"
    className="fixed top-[max(5.5rem,env(safe-area-inset-top))] left-1/2 z-20 flex -translate-x-1/2 items-center gap-3 rounded-2xl border border-stage-line bg-stage-overlay-strong py-1.5 pr-1.5 pl-4 text-[13px] text-white shadow-[0_10px_30px_rgb(0_0_0/0.45)] backdrop-blur-[10px]"
  >
    <span>The big screen has not got this zoom yet</span>
    <Button
      size="sm"
      onClick={onSend}
      title="Send zoom to the big screen (Enter)"
    >
      <Send />
      Send zoom
    </Button>
  </div>
);
