import { cn } from "../../../lib/utils";
import { usagePercent } from "../lib/billingFormat";

/* From here a meter turns amber, matching the API's first usage email. */
const WARN_FROM = 80;

interface UsageBarProps {
  label: string;
  used: number;
  total: number;
  format: (value: number) => string;
  size?: "lg" | "sm";
}

export const UsageBar = ({
  label,
  used,
  total,
  format,
  size = "sm",
}: UsageBarProps) => {
  const percent = usagePercent(used, total);
  const tone =
    percent >= 100
      ? "bg-destructive"
      : percent >= WARN_FROM
        ? "bg-warning"
        : "bg-primary";
  return (
    <div>
      <div className="mb-1.5 flex flex-wrap items-baseline justify-between gap-x-3 gap-y-0.5">
        <span
          className={cn(
            "min-w-0 truncate text-foreground",
            size === "lg" ? "text-[14px] font-semibold" : "text-[13px]",
          )}
        >
          {label}
        </span>
        <span
          className={cn(
            "text-muted-foreground tabular-nums",
            size === "lg" ? "text-[13.5px]" : "text-xs",
          )}
        >
          <span className="font-semibold text-foreground">{format(used)}</span>{" "}
          of {format(total)}
        </span>
      </div>
      <div
        role="meter"
        aria-label={label}
        aria-valuemin={0}
        aria-valuemax={total}
        aria-valuenow={Math.min(used, total)}
        aria-valuetext={`${format(used)} of ${format(total)}`}
        className={cn(
          "overflow-hidden rounded-full bg-foreground/8",
          size === "lg" ? "h-2.5" : "h-1.5",
        )}
      >
        <div
          className={cn("h-full rounded-full transition-[width]", tone)}
          style={{ width: `${percent}%` }}
        />
      </div>
    </div>
  );
};
