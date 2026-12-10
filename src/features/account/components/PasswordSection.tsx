import {
  useEffect,
  useRef,
  useState,
  type ChangeEvent,
  type FormEvent,
} from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { KeyRound } from "lucide-react";
import {
  ACCOUNT_PASSWORD_APP_SECTION,
  changePasswordRequestSchema,
  PASSWORD_MIN_LENGTH,
  VERIFICATION_CODE_LENGTH,
} from "@/contracts/accountContract";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/shared/Field";
import { Panel, PanelTitle } from "@/components/shared/Panel";
import { PasswordInput } from "@/components/shared/PasswordInput";
import { useSubmission } from "../../../hooks/useSubmission";
import { checkForm, type FieldErrors } from "../../../lib/formErrors";
import { useStore } from "../../../store/useStore";
import { changePassword, requestPasswordChangeCode } from "../api/accountApi";
import { CodeInput } from "./CodeInput";
import { FormProblem } from "./FormProblem";

interface PasswordValues {
  code: string;
  newPassword: string;
}

const EMPTY_VALUES: PasswordValues = { code: "", newPassword: "" };

interface PasswordSectionProps {
  email: string;
}

/* Changing the password takes a code emailed to the account, so someone at a device left signed in can't change it alone. The email links back here with #password. */
export const PasswordSection = ({ email }: PasswordSectionProps) => {
  const pushToast = useStore((state) => state.pushToast);
  const location = useLocation();
  const navigate = useNavigate();
  const sectionRef = useRef<HTMLElement>(null);
  const linkedHere = location.hash === `#${ACCOUNT_PASSWORD_APP_SECTION}`;
  const { busy, problem, submit } = useSubmission();
  const codeRequest = useSubmission();
  const [isOpened, setIsOpened] = useState(false);
  const isEnteringCode = isOpened || linkedHere;
  const [sentTo, setSentTo] = useState<string | null>(null);
  const [values, setValues] = useState<PasswordValues>(EMPTY_VALUES);
  const [errors, setErrors] = useState<FieldErrors>({});

  useEffect(() => {
    if (!linkedHere) return;
    sectionRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  }, [linkedHere]);

  const update =
    (field: keyof PasswordValues) => (event: ChangeEvent<HTMLInputElement>) =>
      setValues((current) => ({ ...current, [field]: event.target.value }));

  const sendCode = async () => {
    const sent = await codeRequest.submit(async () => {
      setSentTo((await requestPasswordChangeCode()).sentTo);
    });
    if (!sent) return;
    setValues((current) => ({ ...current, code: "" }));
    setIsOpened(true);
  };

  const close = () => {
    setIsOpened(false);
    if (linkedHere) void navigate({ hash: "" }, { replace: true });
    setSentTo(null);
    setValues(EMPTY_VALUES);
    setErrors({});
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const check = checkForm(changePasswordRequestSchema, values);
    if (!check.valid) {
      setErrors(check.errors);
      return;
    }
    setErrors({});
    const changed = await submit(() => changePassword(check.data));
    if (!changed) return;
    close();
    pushToast("Password changed. Your other devices were signed out.");
  };

  return (
    <section
      ref={sectionRef}
      id={ACCOUNT_PASSWORD_APP_SECTION}
      className="scroll-mt-4"
    >
      <Panel>
        <PanelTitle
          title="Password"
          icon={KeyRound}
          info="Changing the password needs a code sent to the sign-in email. It signs out every other device; this one stays signed in."
        />
        <FormProblem problem={problem ?? codeRequest.problem} />
        {isEnteringCode ? (
          <form onSubmit={handleSubmit} noValidate>
            <p className="mt-0 mb-3.5 text-[13px] text-muted-foreground">
              {sentTo ? (
                <>
                  We emailed a {VERIFICATION_CODE_LENGTH}-digit code to{" "}
                  <span className="font-semibold text-foreground">
                    {sentTo}
                  </span>
                  . Enter it with your new password.
                </>
              ) : (
                `Enter the ${VERIFICATION_CODE_LENGTH}-digit code from the email sent to ${email}, with your new password.`
              )}
            </p>
            <Field label="Code from the email" error={errors.code ?? null}>
              <CodeInput
                className="h-10"
                value={values.code}
                onChange={update("code")}
                aria-invalid={Boolean(errors.code)}
              />
            </Field>
            <Field
              label={`New password (${PASSWORD_MIN_LENGTH}+ characters)`}
              error={errors.newPassword ?? null}
            >
              <PasswordInput
                label="New password"
                autoComplete="new-password"
                value={values.newPassword}
                onChange={update("newPassword")}
                aria-invalid={Boolean(errors.newPassword)}
              />
            </Field>
            <div className="flex flex-wrap gap-2">
              <Button type="submit" variant="secondary" busy={busy}>
                Change password
              </Button>
              <Button
                type="button"
                variant="ghost"
                busy={codeRequest.busy}
                onClick={() => void sendCode()}
              >
                Send a new code
              </Button>
              <Button type="button" variant="ghost" onClick={close}>
                Cancel
              </Button>
            </div>
          </form>
        ) : (
          <>
            <p className="mt-0 mb-3.5 text-[13px] text-muted-foreground">
              We&apos;ll email a code to{" "}
              <span className="font-semibold text-foreground">{email}</span>.
            </p>
            <Button
              variant="secondary"
              busy={codeRequest.busy}
              onClick={() => void sendCode()}
            >
              Email me a code
            </Button>
          </>
        )}
      </Panel>
    </section>
  );
};
