import { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { Clock3, FileText, LogIn } from "lucide-react";
import {
  EXTRA_TIME,
  PLANS,
  TRIAL_DAYS,
  TRIAL_PLAN,
  billingIntervalSchema,
  extraTimeNairaOf,
  isPlanUpgrade,
  paidPlanIdSchema,
  type BillingInterval,
  type BillingOverview,
  type PaidPlanId,
  type Plan,
} from "@/contracts/billingContract";
import { Button } from "@/components/ui/button";
import { Modal } from "@/components/shared/Modal";
import { pageClassName } from "@/components/shared/PageHeader";
import { Panel, PanelTitle } from "@/components/shared/Panel";
import { useDocumentTitle } from "../../../hooks/useDocumentTitle";
import { isAccountsAvailable } from "../../../lib/apiServer";
import routes from "../../../routes";
import { useAuthStore } from "../../account/session/authStore";
import { refreshBilling, useBillingStore } from "../billingStore";
import { IntervalToggle, PlanCatalog } from "../components/PlanCatalog";
import {
  PlanCheckoutDialog,
  type PlanChoice,
} from "../components/PlanCheckoutDialog";
import { NairaAmount } from "../components/NairaAmount";
import { useExchangeRate } from "../hooks/useExchangeRate";
import { formatLongDate, nairaOf } from "../lib/billingFormat";

/* A plan chosen while signed out rides through sign-in in the address, so checkout opens on the way back. */
const PLAN_PARAM = "plan";
const INTERVAL_PARAM = "interval";

const EXAMPLES = [
  { hours: 2, liveOutputsAtOnce: 2, quality: "fullHd" as const },
  { hours: 5, liveOutputsAtOnce: 3, quality: "fullHd" as const },
  { hours: 10, liveOutputsAtOnce: 1, quality: "hd" as const },
];

const FINE_PRINT = [
  `${TRIAL_DAYS}-day ${PLANS[TRIAL_PLAN].name} trial for new accounts, no card.`,
  "Prices are in naira. Plans renew by card at the price you signed up for.",
  "If exchange rates change a plan's price, we email you before your next renewal.",
  "Cancel any time and keep your plan until its period ends.",
  "Monthly plans renew on the same date each month, yearly plans on the same date each year.",
  "Upgrade any time: the new plan is charged in full and starts at once.",
  "To move to a smaller plan or from yearly to monthly, cancel and choose it after your plan ends.",
  "No refunds, credit or carried-over usage.",
  "Extra time lasts 12 months.",
];

const choiceInAddress = (params: URLSearchParams): PlanChoice | null => {
  const plan = paidPlanIdSchema.safeParse(params.get(PLAN_PARAM));
  if (!plan.success) return null;
  const interval = billingIntervalSchema.safeParse(params.get(INTERVAL_PARAM));
  return {
    plan: plan.data,
    interval: interval.success ? interval.data : "month",
  };
};

const returnPath = ({ plan, interval }: PlanChoice): string =>
  `${routes.pricing()}?${PLAN_PARAM}=${plan}&${INTERVAL_PARAM}=${interval}`;

/* Why a plan can't be bought from this account right now, or null when it can. */
interface BlockedPlan {
  label: string;
  hint?: string;
}

/* Plans only move up. Moving down means cancelling and choosing the smaller plan once the paid period ends. */
const blockedPlanOf = (
  overview: BillingOverview,
  choice: PlanChoice,
): BlockedPlan | null => {
  const current =
    overview.source === "subscription" ? overview.subscription : null;
  if (!overview.paymentsAvailable) return { label: "Not available yet" };
  /* A plan whose renewal failed can be replaced by any plan. */
  if (!current || current.status === "past_due") return null;
  if (current.plan === choice.plan && current.interval === choice.interval)
    return { label: "Your plan" };
  if (isPlanUpgrade(current, choice)) return null;
  const endsOn = current.currentPeriodEnd
    ? formatLongDate(current.currentPeriodEnd)
    : null;
  const after = endsOn ? `after ${endsOn}` : "after your plan ends";
  if (current.cancelAtPeriodEnd)
    return {
      label: endsOn ? `Available after ${endsOn}` : "After your plan ends",
      hint: `Your plan is cancelled. Choose this ${after}.`,
    };
  return {
    label:
      current.plan === choice.plan
        ? "Can't switch to monthly"
        : "Can't downgrade",
    hint: `Cancel your plan, then choose this ${after}.`,
  };
};

const SignInPrompt = ({
  choice,
  onClose,
}: {
  choice: PlanChoice | null;
  onClose: () => void;
}) => {
  const next = choice ? returnPath(choice) : routes.pricing();
  return (
    <Modal
      open={choice !== null}
      onClose={onClose}
      title="Sign in to continue"
      width={420}
      footer={
        <>
          <Button variant="secondary" asChild>
            <Link to={routes.signUp(next)}>Create account</Link>
          </Button>
          <Button asChild>
            <Link to={routes.signIn(next)}>
              <LogIn />
              Sign in
            </Link>
          </Button>
        </>
      }
    >
      <p className="m-0 text-[13.5px] text-muted-foreground">
        Sign in to choose {choice ? PLANS[choice.plan].name : "a plan"}.
        Checkout opens right after.
      </p>
    </Modal>
  );
};

export const PricingPage = () => {
  useDocumentTitle("Pricing");
  const [params, setParams] = useSearchParams();
  const [interval, setBillingInterval] = useState<BillingInterval>(
    params.get(INTERVAL_PARAM) === "year" ? "year" : "month",
  );
  const [choice, setChoice] = useState<PlanChoice | null>(null);
  const [signingIn, setSigningIn] = useState<PlanChoice | null>(null);
  const status = useAuthStore((state) => state.status);
  const overview = useBillingStore((state) => state.overview);
  const signedIn = status === "signedIn";
  const accounts = isAccountsAvailable();
  const pricing = useExchangeRate();
  const { rate } = pricing;

  useEffect(() => {
    if (signedIn) void refreshBilling();
  }, [signedIn]);

  /* Back from signing in with a plan in the address: its checkout stays open until closed, which clears the address. */
  const returning = signedIn && overview ? choiceInAddress(params) : null;
  const checkoutChoice =
    choice ??
    (returning && overview && !blockedPlanOf(overview, returning)
      ? returning
      : null);

  const closeCheckout = () => {
    setChoice(null);
    if (params.has(PLAN_PARAM)) setParams({}, { replace: true });
  };

  const choose = (plan: PaidPlanId) => {
    const wanted = { plan, interval };
    if (signedIn) setChoice(wanted);
    else setSigningIn(wanted);
  };

  const actionFor = (plan: Plan) => {
    if (!accounts) return null;
    if (plan.id === "free") {
      if (!signedIn)
        return (
          <Button variant="secondary" className="w-full" asChild>
            <Link to={routes.signUp()}>Start free</Link>
          </Button>
        );
      if (overview?.source === "subscription")
        return (
          <Button variant="ghost" className="w-full" asChild>
            <Link to={routes.billing()}>Manage in Billing</Link>
          </Button>
        );
      return (
        <Button variant="secondary" className="w-full" disabled>
          {overview?.source === "free" ? "Your plan" : "After your trial"}
        </Button>
      );
    }
    const paid = plan.id;
    if (signedIn && !overview)
      return (
        <Button variant="secondary" className="w-full" busy disabled>
          Loading
        </Button>
      );
    const blocked =
      signedIn && overview
        ? blockedPlanOf(overview, { plan: paid, interval })
        : null;
    if (blocked)
      return (
        <>
          <Button variant="secondary" className="w-full" disabled>
            {blocked.label}
          </Button>
          {blocked.hint && (
            <p className="mt-2 mb-0 text-center text-xs leading-snug text-muted-foreground">
              {blocked.hint}
            </p>
          )}
        </>
      );
    const current =
      overview?.source === "subscription" ? overview.subscription : null;
    const label =
      current && current.status !== "past_due"
        ? `Upgrade to ${plan.name}`
        : overview?.source === "trial" && overview.plan === paid
          ? `Keep ${plan.name}`
          : `Choose ${plan.name}`;
    return (
      <Button
        variant={paid === TRIAL_PLAN ? "default" : "secondary"}
        className="w-full"
        onClick={() => choose(paid)}
      >
        {label}
      </Button>
    );
  };

  return (
    <div className={pageClassName}>
      <header className="mx-auto mb-7 max-w-160 text-center">
        <p className="m-0 section-label">Pricing</p>
        <h1 className="mt-2 mb-3 text-[clamp(28px,5vw,40px)] leading-[1.1] font-bold tracking-tight text-foreground">
          Stream your services.{" "}
          <span className="text-primary">Pay for what fits.</span>
        </h1>
        <p className="mx-auto mt-0 mb-5 max-w-120 text-[15px] text-muted-foreground">
          Every plan has the full studio. Plans differ in streaming, storage and
          devices.
        </p>
        <div className="flex justify-center">
          <IntervalToggle value={interval} onChange={setBillingInterval} />
        </div>
      </header>

      <PlanCatalog
        interval={interval}
        pricing={pricing}
        highlight={signedIn && overview ? overview.plan : TRIAL_PLAN}
        includeTestPlan={signedIn && overview?.testPricesAvailable === true}
        actionFor={actionFor}
        badgeFor={(plan) =>
          signedIn && overview?.plan === plan.id
            ? overview.source === "trial"
              ? "Your trial"
              : "Current"
            : plan.id === TRIAL_PLAN
              ? "Most churches"
              : undefined
        }
      />

      <div className="mt-6 grid gap-3.5 lg:grid-cols-2">
        <Panel>
          <PanelTitle title="Pay as you go" icon={Clock3} />
          <p className="mt-0 mb-3 text-[13.5px] text-muted-foreground">
            Extra streaming on any plan:{" "}
            <NairaAmount
              naira={
                rate ? nairaOf(EXTRA_TIME.centsPerOutputHour.hd, rate) : null
              }
              loading={pricing.loading}
            />{" "}
            per output hour at 720p,{" "}
            <NairaAmount
              naira={
                rate
                  ? nairaOf(EXTRA_TIME.centsPerOutputHour.fullHd, rate)
                  : null
              }
              loading={pricing.loading}
            />{" "}
            at 1080p.
          </p>
          <ul className="m-0 grid list-none gap-2 p-0">
            {EXAMPLES.map((example) => (
              <li
                key={`${example.hours}-${example.liveOutputsAtOnce}-${example.quality}`}
                className="flex items-center justify-between gap-3 rounded-xl border border-border bg-background/40 px-3 py-2 text-[13px]"
              >
                <span className="text-muted-foreground">
                  {example.hours} h, {example.liveOutputsAtOnce}{" "}
                  {example.liveOutputsAtOnce === 1 ? "output" : "outputs"},{" "}
                  {example.quality === "hd" ? "720p" : "1080p"}
                </span>
                <NairaAmount
                  naira={
                    rate ? extraTimeNairaOf(example, rate.nairaPerDollar) : null
                  }
                  loading={pricing.loading}
                  className="font-semibold text-foreground tabular-nums"
                />
              </li>
            ))}
          </ul>
        </Panel>
        <Panel>
          <PanelTitle title="Good to know" icon={FileText} />
          <ul className="m-0 grid gap-1.5 pl-4.5 text-[13px] text-muted-foreground">
            {FINE_PRINT.map((line) => (
              <li key={line}>{line}</li>
            ))}
          </ul>
          <Link
            to={routes.billingTerms()}
            className="mt-3 inline-block text-[13px] font-semibold text-primary no-underline hover:underline"
          >
            Billing terms
          </Link>
        </Panel>
      </div>

      {overview && (
        <PlanCheckoutDialog
          overview={overview}
          choice={checkoutChoice}
          onClose={closeCheckout}
        />
      )}
      <SignInPrompt choice={signingIn} onClose={() => setSigningIn(null)} />
    </div>
  );
};
