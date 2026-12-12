import {
  ArrowUpRight,
  Clock3,
  CreditCard,
  Gauge,
  Globe,
  Layers,
  LoaderCircle,
  ReceiptText,
  ShieldCheck,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { PLANS, TRIAL_DAYS, TRIAL_PLAN } from "@/contracts/billingContract";

export interface ReleaseNote {
  icon: LucideIcon;
  title: string;
  text: string;
}

/* Change this when the notes change, so everyone sees the new list once. */
export const RELEASE_ID = "2026-12-12";

export const RELEASE_NOTES: readonly ReleaseNote[] = [
  {
    icon: Globe,
    title: "Pay from anywhere",
    text: "Prices are now in US dollars, paid securely through Bachs. Cards from any country work, and checkout can show the price in your local currency.",
  },
  {
    icon: LoaderCircle,
    title: "See your payment go through",
    text: "After checkout, the Billing page shows your payment being confirmed and your account being upgraded, so you know when it's ready.",
  },
  {
    icon: ShieldCheck,
    title: "Paid twice? Refunded automatically",
    text: "If the same plan is paid for twice, the second payment is refunded in full and your plan stays as it was.",
  },
  {
    icon: CreditCard,
    title: "Card & receipts",
    text: "Update your card and see your receipts from the Billing page.",
  },
  {
    icon: Layers,
    title: "Plans for every church",
    text: `Free, Church, Church Pro and Ministry, monthly or yearly. New accounts get ${TRIAL_DAYS} days of ${PLANS[TRIAL_PLAN].name} free, no card needed.`,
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
