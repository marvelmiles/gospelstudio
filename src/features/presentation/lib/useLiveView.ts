import { useCallback, useState } from "react";
import { isSameView, pannedBy, type StageView } from "./stageView";

export interface LiveView {
  /* What the big screen shows. */
  live: StageView;
  /* The presenter has zoomed or dragged since the big screen last got the view. */
  hasUnsent: boolean;
  send: () => void;
  /* Dragging on the big screen itself moves it at once. */
  panLive: (dx: number, dy: number) => void;
}

/* While live, the big screen keeps its zoom and position until the presenter sends theirs, unless Settings sends them straight away. */
export const useLiveView = (
  working: StageView,
  isLive: boolean,
  sendsStraightAway: boolean,
): LiveView => {
  const holds = isLive && !sendsStraightAway;
  const [sent, setSent] = useState<StageView>(working);
  const [wasHolding, setWasHolding] = useState(holds);
  if (wasHolding !== holds) {
    setWasHolding(holds);
    if (holds) setSent(working);
  }

  const send = useCallback(() => setSent(working), [working]);
  const panLive = useCallback(
    (dx: number, dy: number) =>
      setSent((view) => ({ ...view, pan: pannedBy(view.pan, dx, dy) })),
    [],
  );

  return {
    live: holds ? sent : working,
    hasUnsent: holds && !isSameView(sent, working),
    send,
    panLive,
  };
};
