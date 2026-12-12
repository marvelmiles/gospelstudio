import { describe, expect, it } from "vitest";
import {
  CHECKOUT_IN_PROGRESS,
  CHECKOUT_PAYMENT_PARAM,
  CHECKOUT_RESULT_PARAM,
  paymentReferenceOf,
} from "@/contracts/billingContract";
import { followingPaymentPath } from "./checkoutTab";

describe("following a payment while checkout is open", () => {
  it("links to Billing with the payment's reference", () => {
    const reference = "gs-time-0123456789abcdef0123";
    const link = new URL(followingPaymentPath(reference), "https://app.test");

    expect(link.pathname).toBe("/account/billing");
    expect(link.searchParams.get(CHECKOUT_RESULT_PARAM)).toBe(
      CHECKOUT_IN_PROGRESS,
    );
    expect(
      paymentReferenceOf(link.searchParams.get(CHECKOUT_PAYMENT_PARAM)),
    ).toBe(reference);
  });
});
