import type { DeckLayer } from "../types/layer";
import { isDeckLayer } from "../lib/deckContent";
import {
  pageName,
  type ContentPage,
  type ContentPosition,
  type PagedLayer,
} from "../lib/contentPaging";
import { useContentPages } from "../hooks/useContentPages";
import { useDeckLook } from "../hooks/useContentLook";
import { StepControl } from "./StepControl";

interface PageStepperProps<T extends PagedLayer = PagedLayer> {
  layer: T;
  label: string;
  onShow: (position: ContentPosition) => void;
}

/* Steps through everything an item can show. Nothing appears while it all fits on one page. */
export const PageStepper = ({ layer, ...props }: PageStepperProps) =>
  isDeckLayer(layer) ? (
    <DeckStepper layer={layer} {...props} />
  ) : (
    <Stepper layer={layer} describe={partName} {...props} />
  );

const partName = ({ part }: ContentPage): string => `Part ${part + 1}`;

const DeckStepper = ({ layer, ...props }: PageStepperProps<DeckLayer>) => {
  const slides = useDeckLook(layer).doc?.slides ?? [];
  return (
    <Stepper
      layer={layer}
      describe={(page) => pageName(slides, page)}
      {...props}
    />
  );
};

interface StepperProps extends PageStepperProps {
  describe: (page: ContentPage) => string;
}

const Stepper = ({ layer, label, describe, onShow }: StepperProps) => {
  const { pages, pageIndex } = useContentPages(layer);
  if (pages.length < 2) return null;
  return (
    <StepControl
      label={label}
      index={pageIndex}
      count={pages.length}
      describe={(index) => describe(pages[index])}
      onChange={(index) => onShow(pages[index])}
    />
  );
};
