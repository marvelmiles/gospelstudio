import {
  ArrowUpRight,
  Clock3,
  Gauge,
  Layers,
  ReceiptText,
  Wallet,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { PLANS, TRIAL_DAYS, TRIAL_PLAN } from "@/contracts/billingContract";

export interface ReleaseNote {
  icon: LucideIcon;
  title: string;
  text: string;
}

/* Change this when the notes change, so everyone sees the new list once. */
export const RELEASE_ID = "2026-12-11";

export const RELEASE_NOTES: readonly ReleaseNote[] = [
  {
    icon: Layers,
    title: "Plans for every church",
    text: `Free, Church, Church Pro and Ministry, monthly or yearly. New accounts get ${TRIAL_DAYS} days of ${PLANS[TRIAL_PLAN].name} free, no card needed.`,
  },
  {
    icon: Wallet,
    title: "Pay in naira",
    text: "Pay securely through Paystack. Plans renew by card, and extra time can also be paid by bank transfer or USSD.",
  },
  {
    icon: Clock3,
    title: "Extra streaming time",
    text: "Running short on hours? Top up on any plan. Extra time lasts 12 months.",
  },
  {
    icon: ArrowUpRight,
    title: "Upgrade any time",
    text: "A bigger plan starts straight away. Cancel any time and keep your plan until its period ends.",
  },
  {
    icon: Gauge,
    title: "See your usage",
    text: "The Usage page shows streaming time for each device. We email you at 80% and 95% of your hours.",
  },
  {
    icon: ReceiptText,
    title: "Invoices on hand",
    text: "Every payment is listed on the Billing page, with a PDF invoice to download.",
  },
];
