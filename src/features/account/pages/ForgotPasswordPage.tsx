import { useState, type FormEvent } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { forgotPasswordRequestSchema } from "@/contracts/authContract";
import { Input } from "@/components/ui/input";
import { useDocumentTitle } from "../../../hooks/useDocumentTitle";
import { useSubmission } from "../../../hooks/useSubmission";
import { checkForm, type FieldErrors } from "../../../lib/formErrors";
import routes from "../../../routes";
import { requestPasswordReset } from "../api/authApi";
import { AuthSubmitButton } from "../components/AuthButtons";
import { AuthField } from "../components/AuthField";
import { BackToSignInLink } from "../components/AuthLink";
import { AuthPageLayout } from "../components/AuthPageLayout";
import { FormProblem } from "../components/FormProblem";
import {
  emailFromForgotPasswordState,
  forgotPasswordStateOf,
} from "../lib/forgotPasswordState";

export const ForgotPasswordPage = () => {
  useDocumentTitle("Reset your password");
  const location = useLocation();
  const navigate = useNavigate();
  const { busy, problem, submit } = useSubmission();
  const [email, setEmail] = useState(() =>
    emailFromForgotPasswordState(location.state),
  );
  const [errors, setErrors] = useState<FieldErrors>({});

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const check = checkForm(forgotPasswordRequestSchema, { email });
    if (!check.valid) {
      setErrors(check.errors);
      return;
    }
    setErrors({});
    const sent = await submit(() =>
      requestPasswordReset({ email: check.data.email }),
    );
    if (sent)
      navigate(routes.resetPassword(), {
        state: forgotPasswordStateOf(check.data.email),
      });
  };

  return (
    <AuthPageLayout
      title="Reset your password"
      description="Enter your account's email and we'll send you a 6-digit code to reset your password."
      footer={<BackToSignInLink />}
    >
      <FormProblem problem={problem} />
      <form onSubmit={handleSubmit} noValidate>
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
        <AuthSubmitButton busy={busy}>Send code</AuthSubmitButton>
      </form>
    </AuthPageLayout>
  );
};
