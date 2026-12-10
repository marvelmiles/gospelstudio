import type { ComponentProps } from "react";
import { VERIFICATION_CODE_LENGTH } from "@/contracts/accountContract";
import { Input } from "@/components/ui/input";
import { cn } from "../../../lib/utils";

type CodeInputProps = Omit<
  ComponentProps<"input">,
  "type" | "inputMode" | "autoComplete" | "maxLength"
>;

/* The box for a code from an email. one-time-code lets phones offer the code from the mail app; room is left for a pasted "123 456". */
export const CodeInput = ({ className, ...props }: CodeInputProps) => (
  <Input
    {...props}
    type="text"
    inputMode="numeric"
    autoComplete="one-time-code"
    spellCheck={false}
    maxLength={VERIFICATION_CODE_LENGTH + 1}
    className={cn("font-mono text-lg tracking-[0.3em]", className)}
  />
);
