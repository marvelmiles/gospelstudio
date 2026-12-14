import {
  REMEMBERED_SESSION_DAYS,
  SESSION_HOURS,
} from "@/contracts/authContract";
import { CheckboxField } from "@/components/shared/CheckboxField";

interface RememberMeFieldProps {
  checked: boolean;
  onChange: (checked: boolean) => void;
}

export const RememberMeField = ({
  checked,
  onChange,
}: RememberMeFieldProps) => (
  <div className="mb-5">
    <CheckboxField
      label="Remember me"
      hint={`Stay signed in on this device for ${REMEMBERED_SESSION_DAYS} days. Otherwise you're signed out after ${SESSION_HOURS} hours.`}
      checked={checked}
      onChange={onChange}
    />
  </div>
);
