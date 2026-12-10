import { describe, expect, it } from "vitest";
import { passwordResetLink } from "@/contracts/authContract";
import { emailFromResetLink } from "./resetLink";

describe("reset link", () => {
  it("reads back the email the reset email linked with", () => {
    const link = new URL(
      passwordResetLink("https://gospelstudio.app", "media+av@gracechapel.org"),
    );
    expect(emailFromResetLink(link.hash)).toBe("media+av@gracechapel.org");
  });

  it("ignores a missing or broken email", () => {
    expect(emailFromResetLink("")).toBeNull();
    expect(emailFromResetLink("#email=not-an-email")).toBeNull();
    expect(emailFromResetLink("#token=abc")).toBeNull();
  });
});
