import { useEffect, useState, type ReactNode } from "react";
import { useSearchParams } from "react-router-dom";
import {
  CircleAlert,
  CircleCheck,
  ExternalLink,
  Info,
  Loader2,
  Undo2,
} from "lucide-react";
import {
  CHECKOUT_IN_PROGRESS,
  CHECKOUT_PAYMENT_PARAM,
  CHECKOUT_RESULT_PARAM,
  paymentReferenceOf,
  type PaymentConfirmation,
} from "@/contracts/billingContract";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { cn } from "../../../lib/utils";
import { syncBilling } from "../billingStore";
import { checkoutLinkOf } from "../lib/checkoutTab";
import {
  usePaymentConfirmation,
  type PaymentProgress,
} from "../hooks/usePaymentConfirmation";

/* Without a reference to follow, the API is asked to check recent payments a few times until the purchase shows. */
const AFTER_CHECKOUT_REFRESH_MS = [1500, 4000, 9000, 20_000];

type Tone =
  "working" | "success" | "refunded" | "neutral" | "warning" | "declined";

const TONE_CLASSES: Record<Tone, string> = {
  working: "border-primary/40 bg-primary/5",
  success: "border-success/40 bg-success/10",
  refunded: "",
  neutral: "",
  warning: "border-warning/50 bg-warning/10",
  declined: "border-warning/50 bg-warning/10",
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
  declined: <CircleAlert aria-hidden className="text-warning" />,
};

const BUSY_TONES: ReadonlySet<Tone> = new Set(["working", "warning"]);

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

const CANCELLED_HERE: NoticeText = {
  ...CANCELLED,
  body: "Nothing was charged. You can close the checkout tab.",
};

const sentenceOf = (text: string): string =>
  /[.!?]$/.test(text) ? text : `${text}.`;

const readyLineOf = ({ kind, description }: PaymentConfirmation): string =>
  kind === "plan"
    ? `Your new plan is active: ${description}.`
    : "Your extra streaming time is ready to use.";

const addingLineOf = ({ kind, description }: PaymentConfirmation): string =>
  kind === "plan"
    ? `Adding ${description} to your account.`
    : "Adding your extra streaming time to your account.";

/* awaitingBuyer: checkout is open in another tab, so the buyer may still be paying. */
const textOf = (
  { confirmation, slow, unknown }: PaymentProgress,
  awaitingBuyer: boolean,
): NoticeText => {
  if (unknown) return RECEIVED;
  const state = confirmation?.state ?? "confirming";
  if (awaitingBuyer && state === "confirming") {
    const reason = confirmation?.failureReason;
    return reason
      ? {
          tone: "declined",
          title: "Your payment didn't go through",
          body: `${sentenceOf(reason)} Nothing was charged. Try another card or payment method in the checkout tab, or cancel.`,
        }
      : {
          tone: "working",
          title: "Finish paying in the checkout tab",
          body: "Checkout opened in a new tab. This page updates as soon as your payment goes through.",
        };
  }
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
      title: awaitingBuyer
        ? "Checkout closed without paying"
        : "Payment not completed",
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
  actions: ReactNode;
}

const Notice = ({ text, actions }: NoticeProps) => (
  <Alert
    role="status"
    aria-live="polite"
    aria-busy={BUSY_TONES.has(text.tone)}
    className={cn("mb-3.5", TONE_CLASSES[text.tone])}
  >
    {ICONS[text.tone]}
    <AlertTitle>{text.title}</AlertTitle>
    <AlertDescription className="flex flex-wrap items-center justify-between gap-2">
      <span>{text.body}</span>
      <span className="flex flex-wrap gap-1.5">{actions}</span>
    </AlertDescription>
  </Alert>
);

const DismissButton = ({ onDismiss }: { onDismiss: () => void }) => (
  <Button size="sm" variant="ghost" onClick={onDismiss}>
    Dismiss
  </Button>
);

interface FollowedPaymentProps {
  reference: string;
  awaitingBuyer: boolean;
  onDismiss: () => void;
}

const FollowedPayment = ({
  reference,
  awaitingBuyer,
  onDismiss,
}: FollowedPaymentProps) => {
  const progress = usePaymentConfirmation(reference, { awaitingBuyer });
  const [cancelled, setCancelled] = useState(false);
  const stillPaying =
    awaitingBuyer &&
    !progress.unknown &&
    (progress.confirmation?.state ?? "confirming") === "confirming";

  if (cancelled)
    return (
      <Notice
        text={CANCELLED_HERE}
        actions={<DismissButton onDismiss={onDismiss} />}
      />
    );
  if (!stillPaying)
    return (
      <Notice
        text={textOf(progress, awaitingBuyer)}
        actions={<DismissButton onDismiss={onDismiss} />}
      />
    );

  const link = checkoutLinkOf(reference);
  return (
    <Notice
      text={textOf(progress, awaitingBuyer)}
      actions={
        <>
          {link && (
            <Button size="sm" variant="secondary" asChild>
              <a href={link} target="_blank" rel="noopener noreferrer">
                Open checkout again
                <ExternalLink />
              </a>
            </Button>
          )}
          <Button size="sm" variant="ghost" onClick={() => setCancelled(true)}>
            Cancel
          </Button>
        </>
      }
    />
  );
};

const UnfollowedPayment = ({ onDismiss }: { onDismiss: () => void }) => {
  useEffect(() => {
    const timers = AFTER_CHECKOUT_REFRESH_MS.map((delay) =>
      window.setTimeout(() => void syncBilling(), delay),
    );
    return () => timers.forEach((timer) => window.clearTimeout(timer));
  }, []);
  return (
    <Notice text={RECEIVED} actions={<DismissButton onDismiss={onDismiss} />} />
  );
};

/* What happened at checkout: from the address checkout sent people back to, or, while checkout is open in another tab, from following the payment here. A paid checkout is followed until the account has what was bought. */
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
    return (
      <Notice
        text={CANCELLED}
        actions={<DismissButton onDismiss={dismiss} />}
      />
    );
  const awaitingBuyer = result === CHECKOUT_IN_PROGRESS;
  if (result !== "success" && !awaitingBuyer) return null;
  if (reference)
    return (
      <FollowedPayment
        key={reference}
        reference={reference}
        awaitingBuyer={awaitingBuyer}
        onDismiss={dismiss}
      />
    );
  return awaitingBuyer ? null : <UnfollowedPayment onDismiss={dismiss} />;
};
