import { useEffect, useState } from "react";
import { Navigate, useSearchParams } from "react-router-dom";
import { CircleCheck, Info } from "lucide-react";
import {
  CHECKOUT_RESULT_PARAM,
  type BillingOverview,
} from "@/contracts/billingContract";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { LoadingArea } from "@/components/shared/LoadingArea";
import { PageHeader, pageClassName } from "@/components/shared/PageHeader";
import { useDocumentTitle } from "../../../hooks/useDocumentTitle";
import routes from "../../../routes";
import { OfflineNotice } from "../../account/components/OfflineNotice";
import { useAuthStore } from "../../account/session/authStore";
import { syncBilling, useBillingStore } from "../billingStore";
import { CancelDialog } from "../components/CancelDialog";
import { CurrentPlanPanel } from "../components/CurrentPlanPanel";
import { ExtraTimeDialog } from "../components/ExtraTimeDialog";
import { ExtraTimePanel } from "../components/ExtraTimePanel";
import { InvoicesSection } from "../components/InvoicesSection";
import {
  PlanCheckoutDialog,
  type PlanChoice,
} from "../components/PlanCheckoutDialog";

/* Paystack may still be finishing the payment when checkout sends people back, so the API is asked to check it a few times until it shows. */
const AFTER_CHECKOUT_REFRESH_MS = [1500, 4000, 9000, 20_000];

const CheckoutResult = () => {
  const [params, setParams] = useSearchParams();
  const result = params.get(CHECKOUT_RESULT_PARAM);

  useEffect(() => {
    if (result !== "success") return;
    const timers = AFTER_CHECKOUT_REFRESH_MS.map((delay) =>
      window.setTimeout(() => void syncBilling(), delay),
    );
    return () => timers.forEach((timer) => window.clearTimeout(timer));
  }, [result]);

  if (result !== "success" && result !== "cancelled") return null;
  const dismiss = () => {
    const next = new URLSearchParams(params);
    next.delete(CHECKOUT_RESULT_PARAM);
    setParams(next, { replace: true });
  };

  return result === "success" ? (
    <Alert className="mb-3.5 border-success/40 bg-success/10">
      <CircleCheck aria-hidden className="text-success-foreground" />
      <AlertTitle>Payment received. Thank you!</AlertTitle>
      <AlertDescription className="flex flex-wrap items-center justify-between gap-2">
        <span>Your plan and invoices update here within a minute.</span>
        <Button size="sm" variant="ghost" onClick={dismiss}>
          Dismiss
        </Button>
      </AlertDescription>
    </Alert>
  ) : (
    <Alert className="mb-3.5">
      <Info aria-hidden />
      <AlertTitle>Checkout cancelled</AlertTitle>
      <AlertDescription className="flex flex-wrap items-center justify-between gap-2">
        <span>Nothing was charged.</span>
        <Button size="sm" variant="ghost" onClick={dismiss}>
          Dismiss
        </Button>
      </AlertDescription>
    </Alert>
  );
};

const BillingContent = ({ overview }: { overview: BillingOverview }) => {
  const [cancelling, setCancelling] = useState(false);
  const [buyingTime, setBuyingTime] = useState(false);
  const [payingFor, setPayingFor] = useState<PlanChoice | null>(null);
  const { subscription } = overview;

  return (
    <>
      <CheckoutResult />
      <div className="grid gap-3.5">
        <CurrentPlanPanel
          overview={overview}
          onCancelPlan={() => setCancelling(true)}
          onPayNow={() =>
            subscription &&
            setPayingFor({
              plan: subscription.plan,
              interval: subscription.interval,
            })
          }
        />
        <ExtraTimePanel
          paymentsAvailable={overview.paymentsAvailable}
          onBuy={() => setBuyingTime(true)}
        />
        <InvoicesSection />
      </div>
      <CancelDialog
        open={cancelling}
        overview={overview}
        onClose={() => setCancelling(false)}
      />
      <ExtraTimeDialog open={buyingTime} onClose={() => setBuyingTime(false)} />
      <PlanCheckoutDialog
        overview={overview}
        choice={payingFor}
        onClose={() => setPayingFor(null)}
      />
    </>
  );
};

export const BillingPage = () => {
  useDocumentTitle("Billing & plan");
  const status = useAuthStore((state) => state.status);
  const account = useAuthStore((state) => state.account);
  const overview = useBillingStore((state) => state.overview);

  useEffect(() => {
    if (status === "signedIn") void syncBilling();
  }, [status]);

  if (status === "restoring") return <LoadingArea />;
  if (status === "unavailable")
    return <Navigate to={routes.pricing()} replace />;
  if (status !== "signedIn" || !account)
    return <Navigate to={routes.signIn(routes.billing())} replace />;

  return (
    <div className={pageClassName}>
      <PageHeader title="Billing & plan" subtitle={account.churchName} />
      <OfflineNotice message="You're offline. Billing comes back when you're online." />
      {overview ? <BillingContent overview={overview} /> : <LoadingArea />}
    </div>
  );
};
