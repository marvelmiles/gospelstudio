import { useId, useState } from "react";
import { AlertTriangle } from "lucide-react";
import { PLANS, type BillingOverview } from "@/contracts/billingContract";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Textarea } from "@/components/ui/textarea";
import { Modal } from "@/components/shared/Modal";
import { userProblemOf, type UserProblem } from "../../../lib/userProblem";
import { useStore } from "../../../store/useStore";
import { FREE_KEEP_LIMIT } from "../../../lib/keepOnReset";
import { FormProblem } from "../../account/components/FormProblem";
import { cancelBilling } from "../api/billingApi";
import { setBillingOverview } from "../billingStore";
import { formatLongDate, formatSize } from "../lib/billingFormat";

interface CancelDialogProps {
  open: boolean;
  overview: BillingOverview;
  onClose: () => void;
}

const FREE = PLANS.free.limits;

/* What Free means in practice, so nobody is surprised the morning after the period ends. */
const FreePlanConsequences = () => (
  <ul className="m-0 grid gap-1 pl-4.5 text-[13px]">
    <li>
      {FREE.streaming.hoursPerMonth} streaming hours a month, 1 platform, 720p
    </li>
    <li>{formatSize(FREE.storageBytes)} cloud storage</li>
    <li>{FREE.signedInDevices} signed-in devices</li>
    <li>{FREE_KEEP_LIMIT} items kept through a reset</li>
    <li>Extra time you bought stays until it expires</li>
  </ul>
);

export const CancelDialog = ({
  open,
  overview,
  onClose,
}: CancelDialogProps) => {
  const id = useId();
  const [understood, setUnderstood] = useState(false);
  const [reason, setReason] = useState("");
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState<UserProblem | null>(null);
  const pushToast = useStore((state) => state.pushToast);

  const close = () => {
    if (busy) return;
    setUnderstood(false);
    setReason("");
    setProblem(null);
    onClose();
  };

  if (!open) return null;
  const name = `${PLANS[overview.plan].name} plan`;
  const periodEnd = overview.subscription?.currentPeriodEnd ?? null;
  const until = periodEnd
    ? formatLongDate(periodEnd)
    : "the end of the period you paid for";

  const confirm = async () => {
    setBusy(true);
    setProblem(null);
    try {
      setBillingOverview(await cancelBilling(reason.trim()));
      pushToast(`${name} cancelled. It stays on until ${until}.`, "success");
      setBusy(false);
      setUnderstood(false);
      setReason("");
      onClose();
    } catch (error) {
      setProblem(userProblemOf(error));
      setBusy(false);
    }
  };

  return (
    <Modal
      open
      onClose={close}
      title={`Cancel ${name}?`}
      width={480}
      dismissible={!busy}
      footer={
        <>
          <Button variant="ghost" disabled={busy} onClick={close}>
            Keep my plan
          </Button>
          <Button
            variant="destructive"
            disabled={!understood}
            busy={busy}
            onClick={() => void confirm()}
          >
            Cancel plan
          </Button>
        </>
      }
    >
      <FormProblem problem={problem} />
      <div className="grid gap-3.5 text-[13.5px] leading-relaxed text-muted-foreground">
        <Alert variant="destructive">
          <AlertTriangle aria-hidden />
          <AlertTitle>No refund or credit</AlertTitle>
          <AlertDescription className="text-destructive-foreground">
            Your plan stays on until {until}, then moves to Free. You won&apos;t
            be charged again. We&apos;ll email you 3 days and 1 day before it
            ends. To move to a smaller plan, choose it after that date.
          </AlertDescription>
        </Alert>
        <div>
          <p className="mt-0 mb-1.5 font-semibold text-foreground">
            Free includes:
          </p>
          <FreePlanConsequences />
        </div>
        <div className="grid gap-1.5">
          <label
            htmlFor={`${id}-reason`}
            className="text-[13px] font-semibold text-foreground"
          >
            Reason <span className="font-normal">(optional)</span>
          </label>
          <Textarea
            id={`${id}-reason`}
            value={reason}
            maxLength={255}
            rows={2}
            onChange={(event) => setReason(event.target.value)}
          />
        </div>
        <div className="flex items-start gap-2.5">
          <Checkbox
            id={`${id}-understood`}
            checked={understood}
            onCheckedChange={(next) => setUnderstood(next === true)}
            className="mt-0.5"
          />
          <label
            htmlFor={`${id}-understood`}
            className="cursor-pointer text-[13px] leading-snug"
          >
            I understand there is no refund or credit.
          </label>
        </div>
      </div>
    </Modal>
  );
};
