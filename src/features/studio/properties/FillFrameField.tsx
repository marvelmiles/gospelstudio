import { SwitchField } from "@/components/shared/SwitchField";

interface FillFrameFieldProps {
  checked: boolean;
  onChange: (checked: boolean) => void;
}

export const FillFrameField = (props: FillFrameFieldProps) => (
  <SwitchField label="Size the words to fill the box" {...props} />
);
