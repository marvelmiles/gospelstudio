import { useState } from "react";
import { AlertTriangle, RotateCcw } from "lucide-react";
import { useStore } from "../../store/useStore";
import { Button } from "@/components/ui/button";
import { InfoTip } from "@/components/shared/InfoTip";
import { SectionTitle } from "@/components/shared/Field";
import { Input } from "@/components/ui/input";
import { Modal } from "@/components/shared/Modal";
import { useKeepSlots } from "@/components/shared/useKeepOnReset";
import { APP_NAME } from "../../lib/appInfo";
import { useAuthStore } from "../account/session/authStore";

const RESET_PHRASE = "ResetApp";

export const ResetSection = ({
  keptItems,
  onBeforeReset,
}: {
  keptItems: string[];
  onBeforeReset: () => void;
}) => {
  const resetApp = useStore((s) => s.resetApp);
  const slots = useKeepSlots();
  const survivors = keptItems.slice(0, slots.limit);
  const leftOut = keptItems.length - survivors.length;
  const isSignedIn = useAuthStore((state) => state.status === "signedIn");
  const [isConfirming, setIsConfirming] = useState(false);
  const [typedPhrase, setTypedPhrase] = useState("");

  return (
    <>
      <SectionTitle
        info={
          <InfoTip title="Reset">
            Restore {APP_NAME} to its original state, exactly like the first
            time you opened it.{" "}
            {keptItems.length > 0
              ? `${Math.min(keptItems.length, slots.limit)} of your plan's ${slots.limit} "keep on reset" slots are in use, and those items will survive.`
              : `Manuscripts, passages, images, videos, themes and productions you mark "Keep on reset" (up to ${slots.limit} on your plan) survive this.`}
          </InfoTip>
        }
      >
        Reset
      </SectionTitle>
      <Button
        variant="destructive"
        onClick={() => {
          setTypedPhrase("");
          setIsConfirming(true);
        }}
      >
        <RotateCcw size={15} />
        Reset App to Defaults
      </Button>

      {isConfirming && (
        <Modal
          open
          onClose={() => setIsConfirming(false)}
          title="Reset everything?"
          width={480}
          footer={
            <>
              <Button
                variant="secondary"
                onClick={() => setIsConfirming(false)}
              >
                Cancel
              </Button>
              <Button
                variant="destructive"
                disabled={typedPhrase.trim() !== RESET_PHRASE}
                onClick={async () => {
                  setIsConfirming(false);
                  onBeforeReset();
                  await resetApp();
                }}
              >
                Reset everything
              </Button>
            </>
          }
        >
          <div className="mb-4 flex gap-3 rounded-[11px] border border-destructive/30 bg-destructive/10 p-3.5">
            <AlertTriangle
              size={20}
              className="mt-px shrink-0 text-destructive-soft"
            />
            <div className="text-[13.5px] leading-[1.6] text-foreground">
              This permanently deletes{" "}
              <strong>
                all your manuscripts, saved passages, images, videos, studio
                productions, custom themes, backgrounds, audio and settings
              </strong>
              , and restores the built-in defaults. You&apos;ll be treated as a
              first-time user again. This can&apos;t be undone, so export a
              backup first if you want to keep anything.
              {survivors.length > 0 && (
                <>
                  {" "}
                  The {survivors.length} item
                  {survivors.length === 1 ? "" : "s"} you marked{" "}
                  <strong>Keep on reset</strong> will survive:{" "}
                  {survivors.join(", ")}.
                </>
              )}
              {leftOut > 0 && (
                <>
                  {" "}
                  Your plan keeps {slots.limit}, so {leftOut} more marked item
                  {leftOut === 1 ? "" : "s"} will be deleted.
                </>
              )}
            </div>
          </div>
          {isSignedIn && (
            <p className="mt-0 mb-3 text-[13.5px] leading-[1.6] text-muted-foreground">
              You&apos;re signed in, so this only resets this device. Your
              account keeps its library, and it downloads here again after the
              reset. To clear this device completely, sign out first.
            </p>
          )}
          <p className="mt-0 mb-2 text-[13.5px] leading-[1.6] text-muted-foreground">
            Type{" "}
            <code className="text-foreground normal-case">{RESET_PHRASE}</code>{" "}
            below to confirm (case-sensitive).
          </p>
          <Input
            value={typedPhrase}
            placeholder={RESET_PHRASE}
            onChange={(event) => setTypedPhrase(event.target.value)}
          />
        </Modal>
      )}
    </>
  );
};
