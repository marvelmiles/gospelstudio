import { describe, expect, it } from "vitest";
import {
  churchNameSchema,
  emailSchema,
  newPasswordSchema,
  passwordChangeLink,
  verificationCodeSchema,
} from "./accountContract";
import { refreshTokenSchema, passwordResetLink } from "./authContract";

describe("account contract", () => {
  it("trims and lowercases email addresses", () => {
    expect(emailSchema.parse("  Media@GraceChapel.ORG ")).toBe(
      "media@gracechapel.org",
    );
    expect(emailSchema.safeParse("not an email").success).toBe(false);
  });

  it("asks for passwords of a sensible length", () => {
    expect(newPasswordSchema.safeParse("short").success).toBe(false);
    expect(newPasswordSchema.safeParse("long enough").success).toBe(true);
    expect(newPasswordSchema.safeParse("x".repeat(129)).success).toBe(false);
  });

  it("requires a church or ministry name", () => {
    expect(churchNameSchema.parse("  Grace Chapel  ")).toBe("Grace Chapel");
    expect(churchNameSchema.safeParse("   ").success).toBe(false);
  });

  it("accepts only well formed session tokens", () => {
    const token = `${"a".repeat(24)}.${"b".repeat(43)}`;
    expect(refreshTokenSchema.safeParse(token).success).toBe(true);
    expect(refreshTokenSchema.safeParse(`${token}x`).success).toBe(false);
  });

  it("puts the email in the reset link fragment so it never reaches a server log", () => {
    expect(
      passwordResetLink("https://gospelstudio.app", "media+av@gracechapel.org"),
    ).toBe(
      "https://gospelstudio.app/reset-password#email=media%2Bav%40gracechapel.org",
    );
    expect(passwordChangeLink("https://gospelstudio.app")).toBe(
      "https://gospelstudio.app/account#password",
    );
  });

  it("takes a six digit code, even when copied with a space or dash", () => {
    expect(verificationCodeSchema.parse(" 123 456 ")).toBe("123456");
    expect(verificationCodeSchema.parse("123-456")).toBe("123456");
    expect(verificationCodeSchema.safeParse("12345").success).toBe(false);
    expect(verificationCodeSchema.safeParse("12345a").success).toBe(false);
    expect(verificationCodeSchema.safeParse("1234567").success).toBe(false);
  });
});
