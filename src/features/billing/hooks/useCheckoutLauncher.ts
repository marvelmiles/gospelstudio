import { useCallback } from "react";
import { useNavigate } from "react-router-dom";
import type { CheckoutStarted } from "@/contracts/billingContract";
import { followingPaymentPath, openCheckout } from "../lib/checkoutTab";

/* Opens checkout in a new tab and brings this tab to Billing, which follows the payment. Resolves true once checkout is open. */
export const useCheckoutLauncher = () => {
  const navigate = useNavigate();
  return useCallback(
    async (start: () => Promise<CheckoutStarted>): Promise<boolean> => {
      const opening = await openCheckout(start);
      if (!opening.inNewTab) return false;
      navigate(followingPaymentPath(opening.reference));
      return true;
    },
    [navigate],
  );
};
