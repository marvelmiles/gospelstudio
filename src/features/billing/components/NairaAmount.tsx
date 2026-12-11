import { formatNaira } from "@/contracts/billingContract";
import { cn } from "../../../lib/utils";

interface NairaAmountProps {
  /* Whole naira, or null until the pricing rate is known. */
  naira: number | null;
  loading: boolean;
  className?: string;
}

/* A naira price, a quiet placeholder while the rate loads, or "Unavailable" when this server takes no payments. */
export const NairaAmount = ({
  naira,
  loading,
  className,
}: NairaAmountProps) => {
  if (naira !== null)
    return <span className={className}>{formatNaira(naira)}</span>;
  if (loading)
    return (
      <span
        className={cn(
          "inline-block h-[0.8em] w-[5ch] animate-pulse rounded bg-foreground/10 align-baseline",
          className,
        )}
      >
        <span className="sr-only">Loading price</span>
      </span>
    );
  return (
    <span className={cn("text-muted-foreground", className)}>Unavailable</span>
  );
};
