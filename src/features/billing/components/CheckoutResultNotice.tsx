import { useEffect, type ReactNode } from "react";
import { useSearchParams } from "react-router-dom";
import { CircleCheck, Info, Loader2, Undo2 } from "lucide-react";
import {
  CHECKOUT_PAYMENT_PARAM,
  CHECKOUT_RESULT_PARAM,
  paymentReferenceOf,
  type PaymentConfirmation,
} from "@/contracts/billingContract";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { cn } from "../../../lib/utils";
import { syncBilling } from "../billingStore";
import {
  usePaymentConfirmation,
  type PaymentProgress,
} from "../hooks/usePaymentConfirmation";

/* Without a reference to follow, the API is asked to check recent payments a few times until the purchase shows. */
const AFTER_CHECKOUT_REFRESH_MS = [1500, 4000, 9000, 20_000];

type Tone = "working" | "success" | "refunded" | "neutral" | "warning";

const TONE_CLASSES: Record<Tone, string> = {
  working: "border-primary/40 bg-primary/5",
  success: "border-success/40 bg-success/10",
  refunded: "",
  neutral: "",
  warning: "border-warning/50 bg-warning/10",
};

interface NoticeText {
  tone: Tone;
  title: string;
  body: string;
}

const ICONS: Record<Tone, ReactNode> = {
  working: <Loader2 aria-hidden className="animate-spin text-primary" />,
  success: <CircleCheck aria-hidden className="text-success-foreground" />,
  refunded: <Undo2 aria-hidden />,
  neutral: <Info aria-hidden />,
  warning: <Loader2 aria-hidden className="animate-spin text-warning" />,
};

const RECEIVED: NoticeText = {
  tone: "success",
  title: "Payment received. Thank you!",
  body: "Your plan and invoices update here within a minute.",
};

const CANCELLED: NoticeText = {
  tone: "neutral",
  title: "Checkout cancelled",
  body: "Nothing was charged.",
};

const readyLineOf = ({ kind, description }: PaymentConfirmation): string =>
  kind === "plan"
    ? `Your new plan is active: ${description}.`
    : "Your extra streaming time is ready to use.";

const addingLineOf = ({ kind, description }: PaymentConfirmation): string =>
  kind === "plan"
    ? `Adding ${description} to your account.`
    : "Adding your extra streaming time to your account.";

const textOf = ({
  confirmation,
  slow,
  unknown,
}: PaymentProgress): NoticeText => {
  if (unknown) return RECEIVED;
  const state = confirmation?.state ?? "confirming";
  if (state === "completed" && confirmation)
    return {
      tone: "success",
      title: "Payment complete. Thank you!",
      body: `${readyLineOf(confirmation)} The invoice is below.`,
    };
  if (state === "refunded")
    return {
      tone: "refunded",
      title: "This plan was already paid for, so we refunded you",
      body: "Your account already had this plan, so the second payment is refunded in full. It reaches your card in 5 to 10 working days.",
    };
  if (state === "failed")
    return {
      tone: "neutral",
      title: "Payment not completed",
      body: "Nothing was charged. You can try again whenever you're ready.",
    };
  if (slow)
    return {
      tone: "warning",
      title: "This is taking longer than usual",
      body: "You don't need to pay again. We keep checking and update this page as soon as it's done.",
    };
  if (state === "upgrading" && confirmation)
    return {
      tone: "working",
      title: "Payment confirmed. Upgrading your account…",
      body: `${addingLineOf(confirmation)} This takes a few seconds.`,
    };
  return {
    tone: "working",
    title: "Confirming your payment…",
    body: "Waiting for Bachs to confirm it. This usually takes a few seconds, and you don't need to pay again.",
  };
};

interface NoticeProps {
  text: NoticeText;
  onDismiss: () => void;
}

const Notice = ({ text, onDismiss }: NoticeProps) => (
  <Alert
    role="status"
    aria-live="polite"
    aria-busy={text.tone === "working" || text.tone === "warning"}
    className={cn("mb-3.5", TONE_CLASSES[text.tone])}
  >
    {ICONS[text.tone]}
    <AlertTitle>{text.title}</AlertTitle>
    <AlertDescription className="flex flex-wrap items-center justify-between gap-2">
      <span>{text.body}</span>
      <Button size="sm" variant="ghost" onClick={onDismiss}>
        Dismiss
      </Button>
    </AlertDescription>
  </Alert>
);

const FollowedPayment = ({
  reference,
  onDismiss,
}: {
  reference: string;
  onDismiss: () => void;
}) => {
  const progress = usePaymentConfirmation(reference);
  return <Notice text={textOf(progress)} onDismiss={onDismiss} />;
};

const UnfollowedPayment = ({ onDismiss }: { onDismiss: () => void }) => {
  useEffect(() => {
    const timers = AFTER_CHECKOUT_REFRESH_MS.map((delay) =>
      window.setTimeout(() => void syncBilling(), delay),
    );
    return () => timers.forEach((timer) => window.clearTimeout(timer));
  }, []);
  return <Notice text={RECEIVED} onDismiss={onDismiss} />;
};

/* What happened at checkout, from the address checkout sent people back to. A paid checkout is followed until the account has what was bought. */
export const CheckoutResultNotice = () => {
  const [params, setParams] = useSearchParams();
  const result = params.get(CHECKOUT_RESULT_PARAM);
  const reference = paymentReferenceOf(params.get(CHECKOUT_PAYMENT_PARAM));

  const dismiss = () => {
    const next = new URLSearchParams(params);
    next.delete(CHECKOUT_RESULT_PARAM);
    next.delete(CHECKOUT_PAYMENT_PARAM);
    next.delete("checkout_id");
    setParams(next, { replace: true });
  };

  if (result === "cancelled")
    return <Notice text={CANCELLED} onDismiss={dismiss} />;
  if (result !== "success") return null;
  return reference ? (
    <FollowedPayment
      key={reference}
      reference={reference}
      onDismiss={dismiss}
    />
  ) : (
    <UnfollowedPayment onDismiss={dismiss} />
  );
};
