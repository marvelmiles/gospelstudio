import { ArrowLeft, ArrowRight } from "lucide-react";
import { Kbd } from "@/components/ui/kbd";

interface ChooseHintProps {
  title: string;
  /** How many matches the arrow keys move through. */
  count: number;
}

export const ChooseHint = ({ title, count }: ChooseHintProps) => (
  <div className="flex min-h-5 shrink-0 items-center justify-between gap-2 text-[12px] font-semibold text-subtle-foreground lowest:hidden">
    <span className="truncate">{title}</span>
    {count > 1 && (
      <span className="flex shrink-0 items-center gap-1 font-medium text-muted-foreground touch:hidden">
        <Kbd>
          <ArrowLeft aria-label="Left arrow" />
        </Kbd>
        <Kbd>
          <ArrowRight aria-label="Right arrow" />
        </Kbd>
        Pick another
      </span>
    )}
  </div>
);
