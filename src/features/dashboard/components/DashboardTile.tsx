import type { LucideIcon } from "lucide-react";
import { formatCount } from "../../../lib/formatNumber";
import { cn } from "../../../lib/utils";

type TileTone =
  | "chart-1"
  | "chart-2"
  | "chart-3"
  | "chart-4"
  | "chart-5"
  | "chart-6"
  | "chart-7";

const TONE_CLASSES: Record<TileTone, string> = {
  "chart-1": "bg-chart-1/13 text-chart-1",
  "chart-2": "bg-chart-2/13 text-chart-2",
  "chart-3": "bg-chart-3/13 text-chart-3",
  "chart-4": "bg-chart-4/13 text-chart-4",
  "chart-5": "bg-chart-5/13 text-chart-5",
  "chart-6": "bg-chart-6/13 text-chart-6",
  "chart-7": "bg-chart-7/13 text-chart-7",
};

export interface DashboardTileProps {
  icon: LucideIcon;
  label: string;
  value: number;
  tone: TileTone;
  title: string;
  onClick: () => void;
}

/* One count, stacked: icon on top, then the number and its label, so seven fit side by side on a laptop. */
export const DashboardTile = ({
  icon: Icon,
  label,
  value,
  tone,
  title,
  onClick,
}: DashboardTileProps) => (
  <button
    type="button"
    onClick={onClick}
    title={title}
    className="flex w-full min-w-0 flex-col items-start gap-3 glass bg-card/85 p-3.5 text-left transition-[translate,border-color] duration-150 hover:-translate-y-px hover:border-input"
  >
    <span
      className={cn(
        "grid size-9 shrink-0 place-items-center rounded-xl",
        TONE_CLASSES[tone],
      )}
    >
      <Icon size={17} />
    </span>
    <span className="grid w-full min-w-0 gap-1">
      <span className="text-[24px] leading-none font-semibold text-foreground tabular-nums">
        {formatCount(value)}
      </span>
      <span className="truncate text-[13px] text-muted-foreground">
        {label}
      </span>
    </span>
  </button>
);
