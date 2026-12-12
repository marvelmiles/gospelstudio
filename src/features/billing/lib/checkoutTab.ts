import {
  CHECKOUT_IN_PROGRESS,
  CHECKOUT_PAYMENT_PARAM,
  CHECKOUT_RESULT_PARAM,
  type CheckoutStarted,
} from "@/contracts/billingContract";
import routes from "../../../routes";

const LINK_KEY_PREFIX = "gospelstudio:checkout:";

/* The checkout link of a payment this tab started, so Billing can open it again. */
export const checkoutLinkOf = (reference: string): string | null => {
  try {
    return sessionStorage.getItem(`${LINK_KEY_PREFIX}${reference}`);
  } catch {
    return null;
  }
};

const rememberCheckoutLink = (reference: string, url: string): void => {
  try {
    sessionStorage.setItem(`${LINK_KEY_PREFIX}${reference}`, url);
  } catch {}
};

/* Billing, following a payment whose checkout is open in another tab. */
export const followingPaymentPath = (reference: string): string =>
  `${routes.billing()}?${new URLSearchParams({
    [CHECKOUT_RESULT_PARAM]: CHECKOUT_IN_PROGRESS,
    [CHECKOUT_PAYMENT_PARAM]: reference,
  }).toString()}`;

const showOpening = (tab: Window): void => {
  try {
    tab.document.title = "Opening checkout";
    tab.document.body.style.cssText =
      "margin:0;display:grid;place-items:center;height:100vh;background:#161719;color:#d4d4d8;font:15px system-ui,sans-serif";
    tab.document.body.textContent = "Opening secure checkout…";
  } catch {}
};

export type CheckoutOpening =
  { inNewTab: true; reference: string } | { inNewTab: false };

/* Bachs checkout opens in a new tab, so GospelStudio stays open behind it: a failed card leaves the buyer on Bachs' pages with no way back, and here they can follow the payment, open checkout again or cancel. The tab is opened before the API is asked, since browsers only allow it straight after a click. If it is blocked, checkout opens in this tab instead. */
export const openCheckout = async (
  start: () => Promise<CheckoutStarted>,
): Promise<CheckoutOpening> => {
  const tab = window.open("", "_blank");
  if (tab) showOpening(tab);
  try {
    const { url, reference } = await start();
    if (!tab || tab.closed) {
      window.location.assign(url);
      return { inNewTab: false };
    }
    tab.opener = null;
    tab.location.href = url;
    rememberCheckoutLink(reference, url);
    return { inNewTab: true, reference };
  } catch (error) {
    tab?.close();
    throw error;
  }
};
