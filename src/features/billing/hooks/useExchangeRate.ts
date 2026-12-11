import { useEffect, useState } from "react";
import type { ExchangeRate } from "@/contracts/billingContract";
import { fetchExchangeRate } from "../api/billingApi";

/* The rate changes about once a month, so one read is shared by every price on screen until the page reloads. A failed read is tried again on the next mount. */
let shared: Promise<ExchangeRate | null> | null = null;
let known: ExchangeRate | null = null;

const loadRate = (): Promise<ExchangeRate | null> => {
  shared ??= fetchExchangeRate().then(
    (rate) => {
      known = rate;
      return rate;
    },
    () => {
      shared = null;
      return null;
    },
  );
  return shared;
};

export interface PricingRate {
  /* The rate naira prices are worked out at; null while loading or when payments are off. */
  rate: ExchangeRate | null;
  loading: boolean;
}

export const useExchangeRate = (): PricingRate => {
  const [state, setState] = useState<PricingRate>(() => ({
    rate: known,
    loading: known === null,
  }));

  useEffect(() => {
    let isCurrent = true;
    void loadRate().then((rate) => {
      if (isCurrent) setState({ rate, loading: false });
    });
    return () => {
      isCurrent = false;
    };
  }, []);

  return state;
};
