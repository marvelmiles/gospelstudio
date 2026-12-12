import { useEffect, useState } from "react";
import type {
  PaymentConfirmation,
  PaymentState,
} from "@/contracts/billingContract";
import { ApiRequestError } from "../../../lib/jsonApi";
import { onRealtime } from "../../realtime/realtimeEvents";
import { fetchPaymentStatus } from "../api/billingApi";
import { syncBilling } from "../billingStore";

const FINAL_STATES: ReadonlySet<PaymentState> = new Set([
  "completed",
  "refunded",
  "failed",
]);

const CHECK_EVERY_MS = 2500;
/* Most payments are confirmed in seconds. Past this, the page says it is taking longer and checks less often. */
const SLOW_AFTER_MS = 2 * 60 * 1000;
const SLOW_CHECK_EVERY_MS = 15_000;
const STOP_AFTER_MS = 15 * 60 * 1000;
/* A Bachs checkout stays open this long, so a buyer still paying in another tab is followed until then. */
const CHECKOUT_OPEN_MS = 60 * 60 * 1000;

export interface PaymentProgress {
  confirmation: PaymentConfirmation | null;
  /* Still not settled after SLOW_AFTER_MS. While the buyer may still be paying, that alone means nothing is wrong. */
  slow: boolean;
  /* The API has no such payment for this account. */
  unknown: boolean;
}

/* A malformed reference, or one that is not this account's. Anything else, such as being offline or rate limited, is tried again. */
const isUnknownPayment = (error: unknown): boolean =>
  error instanceof ApiRequestError &&
  (error.status === 400 || error.status === 404);

const isFinal = (confirmation: PaymentConfirmation): boolean =>
  FINAL_STATES.has(confirmation.state);

interface FollowOptions {
  /* Checkout is still open in another tab, so the buyer may not have paid yet. */
  awaitingBuyer?: boolean;
}

/* Follows one payment until the account has what was bought, it was refunded, or it failed. A billing change pushed by the API, such as a declined card, checks at once. */
export const usePaymentConfirmation = (
  reference: string,
  { awaitingBuyer = false }: FollowOptions = {},
): PaymentProgress => {
  const [confirmation, setConfirmation] = useState<PaymentConfirmation | null>(
    null,
  );
  const [slow, setSlow] = useState(false);
  const [unknown, setUnknown] = useState(false);

  useEffect(() => {
    const startedAt = Date.now();
    let finished = false;
    let checking = false;
    let timer: number | undefined;

    const finish = () => {
      finished = true;
      window.clearTimeout(timer);
      void syncBilling();
    };

    const scheduleNext = () => {
      const elapsed = Date.now() - startedAt;
      if (elapsed >= (awaitingBuyer ? CHECKOUT_OPEN_MS : STOP_AFTER_MS)) return;
      const isSlow = elapsed >= SLOW_AFTER_MS;
      if (isSlow) setSlow(true);
      timer = window.setTimeout(
        () => void check(),
        isSlow ? SLOW_CHECK_EVERY_MS : CHECK_EVERY_MS,
      );
    };

    const check = async () => {
      if (finished || checking) return;
      checking = true;
      window.clearTimeout(timer);
      try {
        const next = await fetchPaymentStatus(reference);
        if (finished) return;
        setConfirmation(next);
        if (isFinal(next)) {
          finish();
          return;
        }
      } catch (error) {
        if (finished) return;
        if (isUnknownPayment(error)) {
          setUnknown(true);
          finish();
          return;
        }
      } finally {
        checking = false;
      }
      scheduleNext();
    };

    void check();
    const stopListening = onRealtime("billingChanged", () => void check());
    return () => {
      finished = true;
      window.clearTimeout(timer);
      stopListening();
    };
  }, [reference, awaitingBuyer]);

  return { confirmation, slow, unknown };
};
