import type { ReactNode } from "react";

export const TrayNote = ({ children }: { children: ReactNode }) => (
  <p className="m-auto max-w-prose text-center text-[12.5px] leading-relaxed text-muted-foreground">
    {children}
  </p>
);
