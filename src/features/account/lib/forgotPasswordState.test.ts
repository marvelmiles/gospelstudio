import { describe, expect, it } from "vitest";
import {
  emailFromForgotPasswordState,
  forgotPasswordStateOf,
} from "./forgotPasswordState";

describe("forgot password state", () => {
  it("carries the email typed on sign in, trimmed", () => {
    const state = forgotPasswordStateOf("  media@gracechapel.org ");
    expect(emailFromForgotPasswordState(state)).toBe("media@gracechapel.org");
  });

  it("starts empty when the page is opened some other way", () => {
    expect(emailFromForgotPasswordState(null)).toBe("");
    expect(emailFromForgotPasswordState({ email: 42 })).toBe("");
  });
});
