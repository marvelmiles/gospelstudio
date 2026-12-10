import { emailSchema } from "@/contracts/accountContract";
import { PASSWORD_RESET_EMAIL_PARAM } from "@/contracts/authContract";

/* The reset email links to /reset-password#email=..., so the page knows which account the code is for without asking again. */
export const emailFromResetLink = (hash: string): string | null => {
  const email = new URLSearchParams(hash.replace(/^#/, "")).get(
    PASSWORD_RESET_EMAIL_PARAM,
  );
  const parsed = emailSchema.safeParse(email);
  return parsed.success ? parsed.data : null;
};
