import { useEffect, useState } from "react";
import { Download, ReceiptText } from "lucide-react";
import {
  formatMoney,
  type Invoice,
  type InvoiceStatus,
} from "@/contracts/billingContract";
import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";
import { Modal } from "@/components/shared/Modal";
import { Panel, PanelTitle } from "@/components/shared/Panel";
import { cn } from "../../../lib/utils";
import { userProblemOf, type UserProblem } from "../../../lib/userProblem";
import { useStore } from "../../../store/useStore";
import { FormProblem } from "../../account/components/FormProblem";
import { downloadInvoice, fetchInvoices } from "../api/billingApi";
import { useBillingStore } from "../billingStore";
import { formatLongDate } from "../lib/billingFormat";

/* The panel shows the latest few; the rest open in a list. */
const SHOWN = 4;

const STATUS_STYLES: Record<InvoiceStatus, string> = {
  paid: "bg-success/16 text-success-foreground",
  failed: "bg-destructive/16 text-destructive-soft",
  refunded: "bg-foreground/10 text-muted-foreground",
};

const STATUS_LABELS: Record<InvoiceStatus, string> = {
  paid: "Paid",
  failed: "Failed",
  refunded: "Refunded",
};

const InvoiceRow = ({ invoice }: { invoice: Invoice }) => {
  const [busy, setBusy] = useState(false);
  const pushToast = useStore((state) => state.pushToast);

  const download = async () => {
    setBusy(true);
    try {
      await downloadInvoice(invoice.id);
    } catch (error) {
      pushToast(userProblemOf(error).message, "error");
    } finally {
      setBusy(false);
    }
  };

  return (
    <li className="flex items-center gap-3 border-t border-border py-2.5 first:border-t-0">
      <div className="min-w-0 flex-1">
        <div className="truncate text-[13.5px] font-semibold text-foreground">
          {invoice.description}
        </div>
        <div className="text-xs text-subtle-foreground">
          {formatLongDate(invoice.createdAt)}
        </div>
      </div>
      <span
        className={cn(
          "hidden rounded-full px-2 py-0.5 text-[11.5px] font-semibold sm:inline-block",
          STATUS_STYLES[invoice.status],
        )}
      >
        {STATUS_LABELS[invoice.status]}
      </span>
      <span className="min-w-16 text-right text-[13.5px] font-semibold text-foreground tabular-nums">
        {formatMoney(invoice.amountCents, invoice.currency)}
      </span>
      <Button
        size="icon-sm"
        variant="ghost"
        title="Download PDF"
        aria-label={`Download the invoice for ${invoice.description}`}
        busy={busy}
        onClick={() => void download()}
      >
        <Download />
      </Button>
    </li>
  );
};

const InvoiceList = ({ invoices }: { invoices: Invoice[] }) => (
  <ul className="m-0 list-none p-0">
    {invoices.map((invoice) => (
      <InvoiceRow key={invoice.id} invoice={invoice} />
    ))}
  </ul>
);

export const InvoicesSection = () => {
  const [invoices, setInvoices] = useState<Invoice[] | null>(null);
  const [problem, setProblem] = useState<UserProblem | null>(null);
  const [showingAll, setShowingAll] = useState(false);
  /* A payment updates the overview, so the list is read again whenever that changes. */
  const loadedAt = useBillingStore((state) => state.loadedAt);

  useEffect(() => {
    let isCurrent = true;
    fetchInvoices().then(
      (next) => {
        if (!isCurrent) return;
        setInvoices(next);
        setProblem(null);
      },
      (error: unknown) => {
        if (isCurrent) setProblem(userProblemOf(error));
      },
    );
    return () => {
      isCurrent = false;
    };
  }, [loadedAt]);

  const more = invoices !== null && invoices.length > SHOWN;

  return (
    <Panel>
      <PanelTitle
        title="Invoices"
        icon={ReceiptText}
        trailing={
          more && (
            <Button
              size="sm"
              variant="ghost"
              onClick={() => setShowingAll(true)}
            >
              View all ({invoices.length})
            </Button>
          )
        }
      />
      <FormProblem problem={problem} />
      {invoices === null && !problem ? (
        <div className="grid place-items-center py-6">
          <Spinner />
        </div>
      ) : invoices && invoices.length === 0 ? (
        <p className="m-0 text-[13.5px] text-muted-foreground">
          No invoices yet.
        </p>
      ) : (
        <InvoiceList invoices={(invoices ?? []).slice(0, SHOWN)} />
      )}
      <Modal
        open={showingAll}
        onClose={() => setShowingAll(false)}
        title="All invoices"
        width={600}
      >
        <InvoiceList invoices={invoices ?? []} />
      </Modal>
    </Panel>
  );
};
