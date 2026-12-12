import { useEffect, useState } from "react";
import { Navigate } from "react-router-dom";
import type { BillingOverview } from "@/contracts/billingContract";
import { LoadingArea } from "@/components/shared/LoadingArea";
import { PageHeader, pageClassName } from "@/components/shared/PageHeader";
import { useDocumentTitle } from "../../../hooks/useDocumentTitle";
import routes from "../../../routes";
import { OfflineNotice } from "../../account/components/OfflineNotice";
import { useAuthStore } from "../../account/session/authStore";
import { syncBilling, useBillingStore } from "../billingStore";
import { CancelDialog } from "../components/CancelDialog";
import { CheckoutResultNotice } from "../components/CheckoutResultNotice";
import { CurrentPlanPanel } from "../components/CurrentPlanPanel";
import { ExtraTimeDialog } from "../components/ExtraTimeDialog";
import { ExtraTimePanel } from "../components/ExtraTimePanel";
import { InvoicesSection } from "../components/InvoicesSection";

const BillingContent = ({ overview }: { overview: BillingOverview }) => {
  const [cancelling, setCancelling] = useState(false);
  const [buyingTime, setBuyingTime] = useState(false);

  return (
    <>
      <div className="grid gap-3.5">
        <CurrentPlanPanel
          overview={overview}
          onCancelPlan={() => setCancelling(true)}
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
      <CheckoutResultNotice />
      {overview ? <BillingContent overview={overview} /> : <LoadingArea />}
    </div>
  );
};
