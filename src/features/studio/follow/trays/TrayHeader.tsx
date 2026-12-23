import type { ReactNode } from "react";
import { HintButton } from "../HintButton";
import type { StepDirection } from "../lib/passageSteps";

interface TrayHeaderProps {
  children: ReactNode;
  noun: string;
  /** Stepping moves the Live screen too, and says so before it is pressed. */
  isLive: boolean;
  onStep: (direction: StepDirection) => void;
}

export const TrayHeader = ({
  children,
  noun,
  isLive,
  onStep,
}: TrayHeaderProps) => {
  const place = isLive ? "on the live screen" : "in the preview";
  return (
    <div className="flex min-h-6.5 shrink-0 items-center justify-between gap-2 lowest:hidden">
      <div className="flex min-w-0 items-center gap-1">{children}</div>
      <div className="flex shrink-0 items-center gap-0.5">
        <HintButton
          keyName="PgUp"
          title={`Show the previous ${noun} ${place}`}
          onClick={() => onStep(-1)}
        >
          Previous
        </HintButton>
        <HintButton
          keyName="PgDn"
          title={`Show the next ${noun} ${place}`}
          onClick={() => onStep(1)}
        >
          {isLive ? "Next, live" : "Next"}
        </HintButton>
      </div>
    </div>
  );
};
