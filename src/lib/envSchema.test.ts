import { describe, expect, it } from "vitest";
import { parseEnvValues, renamedEnvFieldsIn } from "./envSchema";

const VALID = {
  VITE_API_URL: "https://api.gospelstudio.app",
  VITE_SUPPORT_EMAIL: "support@gospelstudio.app",
};

describe("environment variables", () => {
  it("keeps the valid settings when another variable is invalid", () => {
    const { values, invalidFields } = parseEnvValues({
      ...VALID,
      VITE_PLAUSIBLE_DOMAIN: "localhost",
      VITE_RELAY_SERVER_URL: "not a url",
    });
    expect(values).toMatchObject(VALID);
    expect(invalidFields).toEqual([
      "VITE_PLAUSIBLE_DOMAIN",
      "VITE_RELAY_SERVER_URL",
    ]);
  });

  it("treats empty values as not set rather than invalid", () => {
    const { values, invalidFields } = parseEnvValues({
      ...VALID,
      VITE_RELAY_SERVER_URL: "",
      VITE_PLAUSIBLE_API_BASE_URL: "   ",
    });
    expect(invalidFields).toEqual([]);
    expect(values.VITE_RELAY_SERVER_URL).toBeUndefined();
    expect(values.VITE_API_URL).toBe(VALID.VITE_API_URL);
  });

  it("trims stray spaces around values", () => {
    expect(
      parseEnvValues({ VITE_RELAY_SERVER_URL: " https://live.example.com " })
        .values,
    ).toEqual({ VITE_RELAY_SERVER_URL: "https://live.example.com" });
  });

  it("ignores variables it does not know", () => {
    expect(parseEnvValues({ SOMETHING_ELSE: "x" })).toEqual({
      values: {},
      invalidFields: [],
    });
  });
});

describe("renamed environment variables", () => {
  it("names the replacement for a previous name that is still set", () => {
    expect(
      renamedEnvFieldsIn({ VITE_LIVE_RELAY_URL: "https://live.example.com" }),
    ).toEqual([
      {
        previousName: "VITE_LIVE_RELAY_URL",
        currentName: "VITE_RELAY_SERVER_URL",
      },
    ]);
  });

  it("ignores previous names that are empty or not set", () => {
    expect(renamedEnvFieldsIn({ VITE_LIVE_RELAY_URL: "  " })).toEqual([]);
    expect(renamedEnvFieldsIn({})).toEqual([]);
  });
});
