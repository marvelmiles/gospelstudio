import { useContext, useMemo } from "react";
import type { TextFitting } from "../lib/textFit";
import { TextBreakdownContext } from "../render/renderSurface";
import { useProductionStore } from "../store/productionStore";
import { useFontLoadCount } from "./useFontLoadCount";

/* The projector has no production of its own, so it follows the snapshot it was sent. */
export const useTextFitting = (): TextFitting => {
  const fromSnapshot = useContext(TextBreakdownContext);
  const fromProduction = useProductionStore(
    (state) => state.production?.settings.breakdownText ?? true,
  );
  const breakdown = fromSnapshot ?? fromProduction;
  const fontLoads = useFontLoadCount();
  return useMemo(() => ({ breakdown, fontLoads }), [breakdown, fontLoads]);
};
