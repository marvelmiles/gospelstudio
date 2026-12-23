import type { ReactNode } from "react";
import { cn } from "../../../lib/utils";
import { Button } from "@/components/ui/button";
import { Kbd } from "@/components/ui/kbd";

interface HintButtonProps {
  keyName: string;
  title: string;
  onClick: () => void;
  disabled?: boolean;
  className?: string;
  children: ReactNode;
}

/* A shortcut that can also be pressed, for touch screens and the mouse. */
export const HintButton = ({
  keyName,
  className,
  children,
  ...props
}: HintButtonProps) => (
  <Button
    variant="ghost"
    size="sm"
    className={cn("h-7 gap-1.5 px-1.5 text-[12px]", className)}
    {...props}
  >
    <Kbd className="@max-lg/follow:hidden touch:hidden">{keyName}</Kbd>
    {children}
  </Button>
);
