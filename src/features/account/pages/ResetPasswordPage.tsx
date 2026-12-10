import { useEffect, useState, type FormEvent } from "react";
import { useLocation } from "react-router-dom";
import { CircleCheck, KeyRound, MailCheck } from "lucide-react";
import { API_ERROR_CODES } from "@/contracts/apiErrors";
import {
  emailSchema,
  newPasswordSchema,
  PASSWORD_MIN_LENGTH,
  VERIFICATION_CODE_LENGTH,
} from "@/contracts/accountContract";
import { verifyResetCodeRequestSchema } from "@/contracts/authContract";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { PasswordInput } from "@/components/shared/PasswordInput";
import { useDocumentTitle } from "../../../hooks/useDocumentTitle";
import { useSubmission } from "../../../hooks/useSubmission";
import { checkForm, type FieldErrors } from "../../../lib/formErrors";
import { ApiRequestError } from "../../../lib/jsonApi";
import routes from "../../../routes";
import {
  completePasswordReset,
  requestPasswordReset,
  verifyResetCode,
  type ResetCodeCheck,
} from "../api/authApi";
import { AuthLinkButton, AuthSubmitButton } from "../components/AuthButtons";
import { AuthField } from "../components/AuthField";
import { BackToSignInLink } from "../components/AuthLink";
import { AuthPageLayout } from "../components/AuthPageLayout";
import { CodeInput } from "../components/CodeInput";
import { FormProblem } from "../components/FormProblem";
import { emailFromForgotPasswordState } from "../lib/forgotPasswordState";
import { emailFromResetLink } from "../lib/resetLink";

/* The email comes from the link in the reset email, or from Forgot password when the person just asked for a code. */
const knownEmailOf = (routerState: unknown): string | null => {
  const fromLink = emailFromResetLink(window.location.hash);
  if (fromLink) return fromLink;
  const parsed = emailSchema.safeParse(
    emailFromForgotPasswordState(routerState),
  );
  return parsed.success ? parsed.data : null;
};

const isCodeProblem = (error: unknown): boolean =>
  error instanceof ApiRequestError &&
  error.code === API_ERROR_CODES.invalidCode;

export const ResetPasswordPage = () => {
  useDocumentTitle("Reset your password");
  const location = useLocation();
  const [knownEmail] = useState(() => knownEmailOf(location.state));
  const [email, setEmail] = useState(knownEmail ?? "");
  const [code, setCode] = useState("");
  const [password, setPassword] = useState("");
  const [errors, setErrors] = useState<FieldErrors>({});
  const [verified, setVerified] = useState<ResetCodeCheck | null>(null);
  const [isDone, setIsDone] = useState(false);
  const [isNewCodeSent, setIsNewCodeSent] = useState(false);
  const { busy, problem, submit } = useSubmission();
  const resend = useSubmission();

  useEffect(() => {
    if (window.location.hash)
      window.history.replaceState(
        window.history.state,
        "",
        window.location.pathname,
      );
  }, []);

  const handleCode = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const check = checkForm(verifyResetCodeRequestSchema, { email, code });
    if (!check.valid) {
      setErrors(check.errors);
      return;
    }
    setErrors({});
    const accepted = await submit(() => verifyResetCode(check.data));
    if (accepted) setVerified(check.data);
  };

  const handlePassword = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!verified) return;
    const parsed = newPasswordSchema.safeParse(password);
    if (!parsed.success) {
      setErrors({ password: parsed.error.issues[0]?.message ?? "" });
      return;
    }
    setErrors({});
    const reset = await submit(async () => {
      try {
        await completePasswordReset({ ...verified, password: parsed.data });
      } catch (error) {
        if (isCodeProblem(error)) {
          setVerified(null);
          setCode("");
        }
        throw error;
      }
    });
    if (reset) setIsDone(true);
  };

  const sendNewCode = async () => {
    const parsed = emailSchema.safeParse(email);
    if (!parsed.success) {
      setErrors({ email: parsed.error.issues[0]?.message ?? "" });
      return;
    }
    setErrors({});
    setIsNewCodeSent(false);
    const sent = await resend.submit(() =>
      requestPasswordReset({ email: parsed.data }),
    );
    if (sent) {
      setCode("");
      setIsNewCodeSent(true);
    }
  };

  if (isDone)
    return (
      <AuthPageLayout
        icon={CircleCheck}
        title="Password updated"
        description="You've been signed out on all devices."
      >
        <AuthLinkButton to={routes.signIn()}>Sign in</AuthLinkButton>
      </AuthPageLayout>
    );

  if (verified)
    return (
      <AuthPageLayout
        icon={KeyRound}
        title="Set a new password"
        description={
          <>
            Code accepted for{" "}
            <span className="font-semibold text-foreground">
              {verified.email}
            </span>
            . Choose the password to sign in with from now on.
          </>
        }
        footer={<BackToSignInLink />}
      >
        <FormProblem problem={problem} />
        <form onSubmit={handlePassword} noValidate>
          <AuthField
            label="New password"
            hint={`${PASSWORD_MIN_LENGTH}+ characters`}
            error={errors.password}
          >
            {(control) => (
              <PasswordInput
                {...control}
                label="New password"
                autoComplete="new-password"
                autoFocus
                value={password}
                onChange={(event) => setPassword(event.target.value)}
              />
            )}
          </AuthField>
          <AuthSubmitButton busy={busy}>Save password</AuthSubmitButton>
        </form>
      </AuthPageLayout>
    );

  return (
    <AuthPageLayout
      icon={MailCheck}
      title="Enter your code"
      description={
        knownEmail ? (
          <>
            If an account uses{" "}
            <span className="font-semibold text-foreground">{knownEmail}</span>,
            we&apos;ve emailed it a {VERIFICATION_CODE_LENGTH}-digit code. Enter
            it to continue. Check your spam folder if it doesn&apos;t arrive in
            a few minutes.
          </>
        ) : (
          `Enter your account's email and the ${VERIFICATION_CODE_LENGTH}-digit code from the reset email.`
        )
      }
      footer={<BackToSignInLink />}
    >
      <FormProblem problem={problem ?? resend.problem} />
      {isNewCodeSent && (
        <p role="status" className="mb-3.5 text-sm text-muted-foreground">
          A new code is on its way. Only the newest code works.
        </p>
      )}
      <form onSubmit={handleCode} noValidate>
        {!knownEmail && (
          <AuthField label="Email" error={errors.email}>
            {(control) => (
              <Input
                {...control}
                type="email"
                inputMode="email"
                autoComplete="email"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
              />
            )}
          </AuthField>
        )}
        <AuthField
          label="Code"
          hint={`${VERIFICATION_CODE_LENGTH} digits`}
          error={errors.code}
        >
          {(control) => (
            <CodeInput
              {...control}
              autoFocus={Boolean(knownEmail)}
              value={code}
              onChange={(event) => setCode(event.target.value)}
            />
          )}
        </AuthField>
        <AuthSubmitButton busy={busy}>Continue</AuthSubmitButton>
      </form>
      <Button
        type="button"
        variant="ghost"
        className="mt-2 h-10 w-full"
        busy={resend.busy}
        onClick={() => void sendNewCode()}
      >
        Send a new code
      </Button>
    </AuthPageLayout>
  );
};
