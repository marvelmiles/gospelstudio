import { describe, expect, it } from "vitest";
import { withUprightVideo } from "./sdp";

const offer = [
  "v=0",
  "m=video 9 UDP/TLS/RTP/SAVPF 96",
  "a=extmap:2 http://www.webrtc.org/experiments/rtp-hdrext/abs-send-time",
  "a=extmap:3 urn:3gpp:video-orientation",
  "a=rtpmap:96 VP8/90000",
  "",
].join("\r\n");

describe("upright video", () => {
  it("drops the orientation extension so the phone sends upright pictures", () => {
    const upright = withUprightVideo(offer);
    expect(upright).not.toContain("urn:3gpp:video-orientation");
    expect(upright).toContain("abs-send-time");
    expect(upright).toContain("a=rtpmap:96 VP8/90000");
    expect(upright.endsWith("\r\n")).toBe(true);
  });

  it("leaves an offer without the extension as it was", () => {
    const plain = "v=0\r\nm=video 9 UDP/TLS/RTP/SAVPF 96\r\n";
    expect(withUprightVideo(plain)).toBe(plain);
  });
});
