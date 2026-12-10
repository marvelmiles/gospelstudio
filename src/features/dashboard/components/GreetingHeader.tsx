import type { ReactNode } from "react";

interface GreetingHeaderProps {
  label: string;
  heading: string;
  tag: string;
  /* Buttons that sit level with the greeting, on the right. */
  actions?: ReactNode;
}

export const GreetingHeader = ({
  label,
  heading,
  tag,
  actions,
}: GreetingHeaderProps) => (
  <div className="mb-6.5 flex flex-wrap items-end justify-between gap-x-6 gap-y-4">
    <div className="min-w-0">
      <p className="m-0 text-[13px] font-semibold tracking-[1.2px] text-primary">
        {label}
      </p>
      <h1 className="mt-1.5 mb-0 text-[clamp(28px,5.5vw,44px)] font-semibold tracking-[-0.5px] text-foreground">
        {heading}
      </h1>
      <p className="mt-2.5 mb-0 text-[14.5px] text-muted-foreground">{tag}</p>
    </div>
    {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
  </div>
);
