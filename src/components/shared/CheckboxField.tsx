import { useId } from "react";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";

interface CheckboxFieldProps {
  checked: boolean;
  onChange: (checked: boolean) => void;
  label: string;
  hint?: string;
}

export const CheckboxField = ({
  checked,
  onChange,
  label,
  hint,
}: CheckboxFieldProps) => {
  const id = useId();
  const hintId = `${id}-hint`;
  const field = (
    <div className="inline-flex items-center gap-2.25">
      <Checkbox
        id={id}
        checked={checked}
        aria-describedby={hint ? hintId : undefined}
        onCheckedChange={(next) => onChange(next === true)}
      />
      <Label
        htmlFor={id}
        className="cursor-pointer text-[13px] font-normal text-muted-foreground"
      >
        {label}
      </Label>
    </div>
  );
  if (!hint) return field;
  return (
    <div>
      {field}
      <p
        id={hintId}
        className="mt-1 mb-0 pl-6.25 text-xs leading-snug text-muted-foreground"
      >
        {hint}
      </p>
    </div>
  );
};
