import { strFromU8 } from "fflate";
import { describe, expect, it } from "vitest";
import { SDP_DICTIONARY } from "./sdpDictionary";

describe("pairing dictionary", () => {
  it("keeps its quality lines, so devices on older versions still pair", () => {
    expect(strFromU8(SDP_DICTIONARY)).toMatch(
      /\nb=AS:6000\nb=TIAS:6000000\n;x-google-start-bitrate=2500$/,
    );
  });
});
