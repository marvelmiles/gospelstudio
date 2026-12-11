import {
  BILLING_CANCEL_PATH,
  BILLING_CHECKOUT_PATH,
  BILLING_EXTRA_TIME_CHECKOUT_PATH,
  BILLING_INVOICES_PATH,
  BILLING_PATH,
  BILLING_RATE_PATH,
  BILLING_STREAMING_METER_PATH,
  BILLING_SYNC_PATH,
  CANCEL_CONFIRMATION,
  USAGE_PATH,
  billingInvoicePdfPath,
  billingOverviewSchema,
  checkoutStartedSchema,
  invoicesSchema,
  exchangeRateResponseSchema,
  usageReportSchema,
  type BillingOverview,
  type CheckoutItem,
  type CheckoutStarted,
  type ExchangeRate,
  type ExtraTimeChoice,
  type Invoice,
  type StreamQuality,
  type StreamingMeter,
  type UsageReport,
} from "@/contracts/billingContract";
import {
  STREAMING_PASS_PATH,
  streamingPassSchema,
  type StreamingPass,
} from "@/contracts/streamingContract";
import { downloadBlob } from "../../../lib/download";
import {
  callAccountApi,
  sendAccountRequest,
} from "../../account/api/authorizedApi";
import { callPublicApi } from "../../account/api/publicApi";

export const fetchBillingOverview = (): Promise<BillingOverview> =>
  callAccountApi({ path: BILLING_PATH, dataSchema: billingOverviewSchema });

/* Asks the API to check recent payments with Paystack first, so a purchase shows up without waiting for a webhook. */
export const syncBillingOverview = (): Promise<BillingOverview> =>
  callAccountApi({
    path: BILLING_SYNC_PATH,
    method: "POST",
    dataSchema: billingOverviewSchema,
  });

/* acceptTerms is only ever sent as true: the button that calls this stays off until the box is ticked. */
export const startCheckout = (item: CheckoutItem): Promise<CheckoutStarted> =>
  callAccountApi({
    path: BILLING_CHECKOUT_PATH,
    method: "POST",
    body: { item, acceptTerms: true },
    dataSchema: checkoutStartedSchema,
  });

/* testPrice: pay the test price instead, on servers that offer it. */
export const startExtraTimeCheckout = (
  choice: ExtraTimeChoice,
  testPrice = false,
): Promise<CheckoutStarted> =>
  callAccountApi({
    path: BILLING_EXTRA_TIME_CHECKOUT_PATH,
    method: "POST",
    body: { choice, acceptTerms: true, ...(testPrice ? { testPrice } : {}) },
    dataSchema: checkoutStartedSchema,
  });

export const cancelBilling = (reason?: string): Promise<BillingOverview> =>
  callAccountApi({
    path: BILLING_CANCEL_PATH,
    method: "POST",
    body: { confirm: CANCEL_CONFIRMATION, reason: reason || undefined },
    dataSchema: billingOverviewSchema,
  });

/* This month's naira rate, which needs no sign-in; null when the server takes no payments. */
export const fetchExchangeRate = (): Promise<ExchangeRate | null> =>
  callPublicApi({
    path: BILLING_RATE_PATH,
    dataSchema: exchangeRateResponseSchema,
  });

export const fetchInvoices = (): Promise<Invoice[]> =>
  callAccountApi({ path: BILLING_INVOICES_PATH, dataSchema: invoicesSchema });

const FILE_NAME_PATTERN = /filename="([^"]+)"/;

/* Saves the invoice as a PDF the API makes, under the name the API gives it. */
export const downloadInvoice = async (invoiceId: string): Promise<void> => {
  const response = await sendAccountRequest({
    path: billingInvoicePdfPath(invoiceId),
    method: "GET",
    headers: { Accept: "application/pdf" },
  });
  const fileName =
    FILE_NAME_PATTERN.exec(
      response.headers.get("Content-Disposition") ?? "",
    )?.[1] ?? "GospelStudio-invoice.pdf";
  downloadBlob(await response.blob(), fileName);
};

export const chooseStreamingMeter = (
  meter: StreamingMeter,
): Promise<BillingOverview> =>
  callAccountApi({
    path: BILLING_STREAMING_METER_PATH,
    method: "PUT",
    body: meter,
    dataSchema: billingOverviewSchema,
  });

export const fetchUsage = (): Promise<UsageReport> =>
  callAccountApi({ path: USAGE_PATH, dataSchema: usageReportSchema });

export const requestStreamingPass = (
  quality: StreamQuality,
): Promise<StreamingPass> =>
  callAccountApi({
    path: STREAMING_PASS_PATH,
    method: "POST",
    body: { quality },
    dataSchema: streamingPassSchema,
  });
