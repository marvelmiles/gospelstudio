import { useId } from "react";
import { Link } from "react-router-dom";
import { Checkbox } from "@/components/ui/checkbox";
import routes from "../../../routes";

interface TermsAgreementProps {
  checked: boolean;
  onChange: (checked: boolean) => void;
  /* The rule that matters most for this purchase, repeated beside the tick. */
  note: string;
}

/* Every checkout asks for this tick first. The link opens in a new tab so what was chosen here stays put. */
export const TermsAgreement = ({
  checked,
  onChange,
  note,
}: TermsAgreementProps) => {
  const id = useId();
  return (
    <div className="flex items-start gap-2.5 rounded-xl border border-border bg-background/40 px-3 py-2.5">
      <Checkbox
        id={id}
        checked={checked}
        onCheckedChange={(next) => onChange(next === true)}
        className="mt-0.5"
      />
      <label
        htmlFor={id}
        className="cursor-pointer text-[13px] leading-snug text-muted-foreground"
      >
        I have read and agree to the{" "}
        <Link
          to={routes.billingTerms()}
          target="_blank"
          rel="noopener"
          className="font-semibold text-primary underline underline-offset-2"
          onClick={(event) => event.stopPropagation()}
        >
          billing and pricing terms
        </Link>
        . {note}
      </label>
    </div>
  );
};
