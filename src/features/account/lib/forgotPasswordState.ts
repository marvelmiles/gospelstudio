import { z } from "zod";

/* Sign in hands the email it already has to Forgot password, and Forgot password hands it to the code page, through router state, so it never shows in the address bar or history. */
const forgotPasswordStateSchema = z.object({
  email: z.string().max(254),
});

export type ForgotPasswordState = z.infer<typeof forgotPasswordStateSchema>;

export const forgotPasswordStateOf = (email: string): ForgotPasswordState => ({
  email: email.trim(),
});

export const emailFromForgotPasswordState = (state: unknown): string => {
  const parsed = forgotPasswordStateSchema.safeParse(state);
  return parsed.success ? parsed.data.email : "";
};
