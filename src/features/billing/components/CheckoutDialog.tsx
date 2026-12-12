import { useState, type ReactNode } from "react";
import { CreditCard, ExternalLink } from "lucide-react";
import type { CheckoutStarted } from "@/contracts/billingContract";
import { Button } from "@/components/ui/button";
import { Modal } from "@/components/shared/Modal";
import { userProblemOf, type UserProblem } from "../../../lib/userProblem";
import { FormProblem } from "../../account/components/FormProblem";
import { TermsAgreement } from "./TermsAgreement";

interface CheckoutDialogProps {
  open: boolean;
  title: string;
  summary: ReactNode;
  confirmLabel: string;
  start: () => Promise<CheckoutStarted>;
  onClose: () => void;
}

/* The last step before paying: what is being bought, the terms tick, then off to the Bachs checkout page. */
export const CheckoutDialog = ({
  open,
  title,
  summary,
  confirmLabel,
  start,
  onClose,
}: CheckoutDialogProps) => {
  const [agreed, setAgreed] = useState(false);
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState<UserProblem | null>(null);

  const close = () => {
    if (busy) return;
    setAgreed(false);
    setProblem(null);
    onClose();
  };

  const proceed = async () => {
    setBusy(true);
    setProblem(null);
    try {
      const { url } = await start();
      window.location.assign(url);
    } catch (error) {
      setProblem(userProblemOf(error));
      setBusy(false);
    }
  };

  return (
    <Modal
      open={open}
      onClose={close}
      title={title}
      width={500}
      dismissible={!busy}
      footer={
        <>
          <Button variant="ghost" disabled={busy} onClick={close}>
            Not now
          </Button>
          <Button disabled={!agreed} busy={busy} onClick={() => void proceed()}>
            {confirmLabel}
            <ExternalLink />
          </Button>
        </>
      }
    >
      <FormProblem problem={problem} />
      <div className="grid gap-3.5 text-[13.5px] leading-relaxed text-muted-foreground">
        {summary}
        <TermsAgreement
          checked={agreed}
          onChange={setAgreed}
          note="No refunds or credit, except for a duplicate payment."
        />
        <p className="m-0 flex items-center gap-1.5 text-xs text-subtle-foreground">
          <CreditCard size={13} aria-hidden />
          Paid by card through Bachs, in US dollars. Checkout may show your
          local currency.
        </p>
      </div>
    </Modal>
  );
};
