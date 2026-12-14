import {
  Circle,
  Clock3,
  Copy,
  Gauge,
  Layers,
  MonitorSmartphone,
  Radio,
  ReceiptText,
  RefreshCw,
  Smartphone,
  Type,
  ZoomIn,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { PLANS, TRIAL_DAYS, TRIAL_PLAN } from "@/contracts/billingContract";

export interface ReleaseNote {
  icon: LucideIcon;
  title: string;
  text: string;
}

/* Change this when the notes change, so everyone sees the new list once. */
export const RELEASE_ID = "2026-12-14";

const { free, ministry } = PLANS;

export const RELEASE_NOTES: readonly ReleaseNote[] = [
  {
    icon: Type,
    title: "Words that fill the screen",
    text: "In the Studio, Bible passages, manuscripts and text now grow to fill their box. When they don't all fit, the rest moves to another slide by itself. You can turn that off in Studio settings.",
  },
  {
    icon: ZoomIn,
    title: "Zoom any item in a scene",
    text: "Click an item and press + or - to zoom what it shows, or 0 to go back to 100%. The zoom number is beside it. Ctrl and a number still jumps to the same verse or slide.",
  },
  {
    icon: Copy,
    title: "Clone items in the Studio",
    text: "Clone anything in a scene to show it in two places. What you change on one changes on both.",
  },
  {
    icon: Circle,
    title: "Record your service",
    text: "Record the live screen with its sound, pause as you go, then save the recording to your account or download it.",
  },
  {
    icon: Radio,
    title: "Stream to many platforms at once",
    text: "Go live on YouTube, Facebook, Instagram, TikTok, X, Twitch, LinkedIn, Kick or your own RTMP address, all from one Studio. Your plan sets how many at once.",
  },
  {
    icon: MonitorSmartphone,
    title: "Stream from several devices",
    text: "On a paid plan, devices signed in to your account can stream at the same time, each to its own platforms.",
  },
  {
    icon: Gauge,
    title: "Higher streaming limits",
    text: `Plans go up to ${ministry.limits.streaming.hoursPerMonth} hours a month, ${ministry.limits.streaming.platformsAtOnce} platforms and ${ministry.limits.streaming.liveOutputsAtOnce} live streams at once.`,
  },
  {
    icon: Smartphone,
    title: "Sign in on all your devices",
    text: `Use one church account on your laptops, tablets and phones: ${free.limits.signedInDevices} devices on Free and up to ${ministry.limits.signedInDevices} on Ministry. Any of them can be a camera.`,
  },
  {
    icon: RefreshCw,
    title: "Everything stays in sync",
    text: "Manuscripts, Bible passages, pictures, videos, themes and Studio scenes follow you. Change something on one device and the others update.",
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
    icon: ReceiptText,
    title: "Usage and invoices",
    text: "The Usage page shows streaming time for each device. The Billing page keeps every payment with a PDF invoice.",
  },
];
