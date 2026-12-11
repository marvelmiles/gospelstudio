import { Link } from "react-router-dom";
import { Clock3, Plus } from "lucide-react";
import { EXTRA_TIME } from "@/contracts/billingContract";
import { Button } from "@/components/ui/button";
import { Panel, PanelTitle } from "@/components/shared/Panel";
import routes from "../../../routes";
import { useExchangeRate } from "../hooks/useExchangeRate";
import { nairaLabel } from "../lib/billingFormat";

interface ExtraTimePanelProps {
  paymentsAvailable: boolean;
  onBuy: () => void;
}

/* Pay as you go: a top-up for when the plan's hours run short. */
export const ExtraTimePanel = ({
  paymentsAvailable,
  onBuy,
}: ExtraTimePanelProps) => {
  const { rate } = useExchangeRate();
  return (
    <Panel>
      <PanelTitle title="Extra streaming time" icon={Clock3} />
      <p className="mt-0 mb-3 text-[13.5px] text-muted-foreground">
        {rate
          ? `Pay as you go from ${nairaLabel(EXTRA_TIME.centsPerOutputHour.hd, rate)} per output hour.`
          : "Pay as you go, by the output hour."}{" "}
        Lasts 12 months.
      </p>
      <div className="flex flex-wrap gap-2">
        <Button disabled={!paymentsAvailable} onClick={onBuy}>
          <Plus />
          Buy extra time
        </Button>
        <Button variant="secondary" asChild>
          <Link to={`${routes.usage()}?meter=extra`}>Your extra time</Link>
        </Button>
      </div>
    </Panel>
  );
};
