import { useRef, useState, type KeyboardEvent, type PointerEvent } from "react";
import { ArrowLeft, ArrowRight, Check } from "lucide-react";
import { useStore } from "../../store/useStore";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "@/components/ui/dialog";
import { focusDialogItself } from "../../lib/focusDialog";
import { cn } from "../../lib/utils";
import { APP_ICON_PATH } from "../../lib/appInfo";
import { TOUR_STEPS, type TourStep } from "./tourSteps";

/* A horizontal drag this long, in pixels, turns the slide. */
const SWIPE_DISTANCE = 48;
const LAST_STEP = TOUR_STEPS.length - 1;

const clampStep = (step: number): number =>
  Math.min(LAST_STEP, Math.max(0, step));

export const GuideModal = () => {
  const showGuide = useStore((s) => s.showGuide);
  const completeGuide = useStore((s) => s.completeGuide);
  const [step, setStep] = useState(0);
  const swipeStartX = useRef<number | null>(null);

  const isLast = step === LAST_STEP;
  const goTo = (next: number) => setStep(clampStep(next));
  const finish = () => {
    completeGuide();
    setStep(0);
  };

  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key === "ArrowRight") goTo(step + 1);
    else if (event.key === "ArrowLeft") goTo(step - 1);
  };

  const onPointerDown = (event: PointerEvent<HTMLDivElement>) => {
    swipeStartX.current = event.clientX;
  };

  const onPointerUp = (event: PointerEvent<HTMLDivElement>) => {
    const startX = swipeStartX.current;
    swipeStartX.current = null;
    if (startX === null) return;
    const distance = event.clientX - startX;
    if (Math.abs(distance) < SWIPE_DISTANCE) return;
    goTo(distance < 0 ? step + 1 : step - 1);
  };

  const current = TOUR_STEPS[step] ?? TOUR_STEPS[0];

  return (
    <Dialog open={showGuide}>
      <DialogContent
        showCloseButton={false}
        onOpenAutoFocus={focusDialogItself}
        onInteractOutside={(event) => event.preventDefault()}
        onEscapeKeyDown={(event) => {
          event.preventDefault();
          finish();
        }}
        onKeyDown={onKeyDown}
        style={{ maxWidth: "min(440px, calc(100% - 2rem))" }}
        className="flex flex-col gap-0 overflow-hidden rounded-[22px] p-0 sm:max-w-none"
      >
        <div className="flex items-center justify-between px-5 pt-4">
          <span className="text-xs font-medium text-subtle-foreground tabular-nums">
            {step + 1} / {TOUR_STEPS.length}
          </span>
          {!isLast && (
            <Button variant="ghost" size="sm" onClick={finish}>
              Skip
            </Button>
          )}
        </div>

        <div
          className="touch-pan-y overflow-hidden select-none"
          onPointerDown={onPointerDown}
          onPointerUp={onPointerUp}
          onPointerCancel={() => {
            swipeStartX.current = null;
          }}
        >
          <div
            className="flex transition-transform duration-300 ease-out motion-reduce:transition-none"
            style={{ transform: `translateX(-${step * 100}%)` }}
          >
            {TOUR_STEPS.map((tourStep, index) => (
              <section
                key={tourStep.title}
                aria-roledescription="slide"
                aria-label={`${index + 1} of ${TOUR_STEPS.length}`}
                aria-hidden={index !== step}
                inert={index !== step}
                className="flex w-full shrink-0 flex-col items-center px-8 pt-6 pb-2 text-center"
              >
                <div className="relative mb-6 grid size-24 place-items-center">
                  <div
                    aria-hidden
                    className="absolute inset-0 rounded-[28px] bg-primary/15 blur-xl"
                  />
                  <TourStepIcon icon={tourStep.icon} />
                </div>
                <h3 className="m-0 text-[22px] leading-tight font-bold tracking-tight text-foreground">
                  {tourStep.title}
                </h3>
                <p className="mx-auto mt-2.5 mb-0 max-w-80 text-[14.5px] leading-relaxed text-muted-foreground">
                  {tourStep.text}
                </p>
              </section>
            ))}
          </div>
        </div>

        <DialogTitle className="sr-only">{current.title}</DialogTitle>
        <DialogDescription className="sr-only">
          {current.text}
        </DialogDescription>

        <div
          className="flex justify-center gap-1.5 pt-5 pb-1"
          role="group"
          aria-label="Tour steps"
        >
          {TOUR_STEPS.map((tourStep, index) => (
            <button
              key={tourStep.title}
              type="button"
              aria-label={`Go to step ${index + 1}: ${tourStep.title}`}
              aria-current={index === step ? "step" : undefined}
              onClick={() => goTo(index)}
              className={cn(
                "h-1.5 cursor-pointer rounded-full border-0 p-0 transition-all duration-300 motion-reduce:transition-none",
                index === step
                  ? "w-6 bg-primary"
                  : "w-1.5 bg-foreground/20 hover:bg-foreground/35",
              )}
            />
          ))}
        </div>

        <div className="flex items-center justify-between gap-3 px-5 pt-4 pb-5">
          <Button
            variant="ghost"
            onClick={() => goTo(step - 1)}
            disabled={step === 0}
            className={cn(step === 0 && "invisible")}
          >
            <ArrowLeft />
            Back
          </Button>
          {isLast ? (
            <Button onClick={finish}>
              <Check />
              Get started
            </Button>
          ) : (
            <Button onClick={() => goTo(step + 1)}>
              Next
              <ArrowRight />
            </Button>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
};

const TourStepIcon = ({ icon: Icon }: { icon: TourStep["icon"] }) =>
  Icon === "app" ? (
    <img
      src={APP_ICON_PATH}
      alt=""
      width={80}
      height={80}
      className="relative size-20 drop-shadow-lg"
    />
  ) : (
    <div className="relative grid size-20 place-items-center rounded-[24px] border border-primary/20 bg-primary/10 text-primary">
      <Icon size={36} strokeWidth={1.75} aria-hidden />
    </div>
  );
