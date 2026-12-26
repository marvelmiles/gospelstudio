import { useEffect, useState } from "react";
import { ChevronDown } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "@/components/ui/dialog";
import { isAccountsAvailable } from "../../lib/apiServer";
import { focusDialogItself } from "../../lib/focusDialog";
import { useStore } from "../../store/useStore";
import { RELEASE_GROUPS, RELEASE_ID } from "./releaseNotes";
import { useScrolledToEnd } from "./useScrolledToEnd";
import {
  loadSeenRelease,
  saveSeenRelease,
  shouldShowWhatsNew,
} from "./whatsNew";

/* What's new since the last visit, shown once per release. Continue unlocks once the whole list has been seen. */
export const WhatsNewModal = () => {
  const ready = useStore((s) => !s.loading);
  const onboarded = useStore((s) => s.prefs.onboarded);
  const guideOpen = useStore((s) => s.showGuide);
  const [seenRelease, setSeenRelease] = useState(loadSeenRelease);

  const markSeen = () => {
    saveSeenRelease(RELEASE_ID);
    setSeenRelease(RELEASE_ID);
  };

  /* The welcome tour already covers a new user, so this release's notes count as seen. */
  const [guideWasOpen, setGuideWasOpen] = useState(false);
  if (guideOpen && !guideWasOpen) setGuideWasOpen(true);
  useEffect(() => {
    if (guideWasOpen) saveSeenRelease(RELEASE_ID);
  }, [guideWasOpen]);

  const open =
    isAccountsAvailable() &&
    shouldShowWhatsNew({
      releaseId: RELEASE_ID,
      seenRelease,
      ready,
      onboarded,
      guideOpen: guideOpen || guideWasOpen,
    });
  const { ref: listRef, reachedEnd, onScroll } = useScrolledToEnd();

  return (
    <Dialog open={open}>
      <DialogContent
        showCloseButton={false}
        onOpenAutoFocus={focusDialogItself}
        onInteractOutside={(event) => event.preventDefault()}
        onEscapeKeyDown={(event) => {
          event.preventDefault();
          if (reachedEnd) markSeen();
        }}
        style={{ maxWidth: "min(460px, calc(100% - 2rem))" }}
        className="flex max-h-[min(640px,calc(100dvh-2rem))] flex-col gap-0 overflow-hidden rounded-[22px] p-0 sm:max-w-none"
      >
        <div className="px-6 pt-6 pb-3">
          <p className="m-0 section-label">What&apos;s new</p>
          <DialogTitle className="mt-1.5 text-[22px] leading-tight font-bold tracking-tight text-foreground">
            New in GospelStudio
          </DialogTitle>
          <DialogDescription className="mt-1 text-[13.5px] text-muted-foreground">
            Here&apos;s what we&apos;ve added since your last visit.
          </DialogDescription>
        </div>

        <div
          ref={listRef}
          onScroll={onScroll}
          tabIndex={0}
          role="region"
          aria-label="New features"
          className="min-h-0 flex-1 overflow-y-auto px-6 pb-2 outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset"
        >
          <ul className="m-0 grid list-none gap-3 p-0">
            {RELEASE_GROUPS.map(({ icon: Icon, title, points }) => (
              <li
                key={title}
                className="flex gap-3 rounded-2xl border border-border bg-background/40 p-3.5"
              >
                <span className="grid size-9 shrink-0 place-items-center rounded-xl border border-primary/20 bg-primary/10 text-primary">
                  <Icon size={18} strokeWidth={1.9} aria-hidden />
                </span>
                <div className="min-w-0">
                  <h3 className="m-0 text-[14.5px] font-semibold text-foreground">
                    {title}
                  </h3>
                  <ul className="mt-1 mb-0 grid list-disc gap-1 pl-4 text-[13px] leading-snug text-muted-foreground marker:text-subtle-foreground">
                    {points.map((point) => (
                      <li key={point}>{point}</li>
                    ))}
                  </ul>
                </div>
              </li>
            ))}
          </ul>
        </div>

        <div className="flex items-center justify-between gap-3 border-t border-border px-6 py-4">
          <span
            aria-live="polite"
            className="flex items-center gap-1 text-xs text-subtle-foreground"
          >
            {!reachedEnd && (
              <>
                <ChevronDown size={14} aria-hidden />
                Scroll to see everything
              </>
            )}
          </span>
          <Button disabled={!reachedEnd} onClick={markSeen}>
            Continue
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
};
