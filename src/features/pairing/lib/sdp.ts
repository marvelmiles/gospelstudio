import { MAX_VIDEO_BITRATE, START_VIDEO_BITRATE } from "./videoQuality";

const LINE_BREAK = "\r\n";

const CANDIDATE_PREFIX = "a=candidate:";
const CANDIDATE_TRANSPORT = /^a=candidate:\S+ \d+ (\S+)/;
const LINK_LOCAL_ADDRESS = /^(169\.254\.|fe80:)/i;

const isCandidate = (line: string): boolean =>
  line.startsWith(CANDIDATE_PREFIX);

const isUnreachableCandidate = (line: string): boolean => {
  const transport = line.match(CANDIDATE_TRANSPORT)?.[1];
  if (!transport) return false;
  if (transport.toLowerCase() === "tcp") return true;
  return LINK_LOCAL_ADDRESS.test(line.split(" ")[4] ?? "");
};

export const compactSdp = (sdp: string): string => {
  const lines = sdp.split(/\r\n|\n/).filter((line) => line.trim() !== "");
  const kept = lines.filter(
    (line) => !isCandidate(line) || !isUnreachableCandidate(line),
  );
  return (kept.some(isCandidate) ? kept : lines).join("\n");
};

export const withVideoQualityHints = (sdp: string): string => {
  return withStartBitrate(withVideoBandwidth(withFullHdLevel(sdp)));
};

const H264_LEVEL_3_1 = /(profile-level-id=[0-9a-f]{4})1f/gi;
const LEVEL_4_2 = "2a";

/* Browsers offer H.264 at level 3.1, which only covers 720p at 30 frames a second. Some phones, iPhones among them, hold their encoder to the level offered, so the Studio offers the one full HD needs. */
const withFullHdLevel = (sdp: string): string =>
  sdp.replace(H264_LEVEL_3_1, `$1${LEVEL_4_2}`);

const VIDEO_ORIENTATION_EXTENSION = "urn:3gpp:video-orientation";

/* Without the orientation extension the phone turns each picture upright itself before sending it, so a phone held sideways arrives as a wide picture on every screen, not a tall one with a note to turn it. */
export const withUprightVideo = (sdp: string): string =>
  sdp
    .split(/\r\n|\n/)
    .filter(
      (line) =>
        !(
          line.startsWith("a=extmap:") &&
          line.includes(VIDEO_ORIENTATION_EXTENSION)
        ),
    )
    .join(LINE_BREAK);

const withVideoBandwidth = (sdp: string): string => {
  const kilobitsPerSecond = Math.round(MAX_VIDEO_BITRATE / 1000);
  const out: string[] = [];
  let inVideoSection = false;
  let bandwidthPending = false;

  for (const line of sdp.split(/\r\n|\n/)) {
    if (line.startsWith("m=")) {
      inVideoSection = line.startsWith("m=video");
      bandwidthPending = inVideoSection;
      out.push(line);
      continue;
    }
    if (bandwidthPending && line.startsWith("a=")) {
      out.push(`b=AS:${kilobitsPerSecond}`, `b=TIAS:${MAX_VIDEO_BITRATE}`);
      bandwidthPending = false;
    }
    if (inVideoSection && line.startsWith("b=")) continue;
    out.push(line);
  }

  return out.join(LINE_BREAK);
};

const START_BITRATE_PARAM = "x-google-start-bitrate";

const withStartBitrate = (sdp: string): string => {
  const kilobitsPerSecond = Math.round(START_VIDEO_BITRATE / 1000);
  const out: string[] = [];
  let inVideoSection = false;

  for (const line of sdp.split(/\r\n|\n/)) {
    if (line.startsWith("m=")) {
      inVideoSection = line.startsWith("m=video");
      out.push(line);
      continue;
    }
    const formatParameters = inVideoSection
      ? line.match(/^a=fmtp:\d+ (.+)$/)
      : null;
    out.push(
      formatParameters && !formatParameters[1].includes(START_BITRATE_PARAM)
        ? `${line};${START_BITRATE_PARAM}=${kilobitsPerSecond}`
        : line,
    );
  }

  return out.join(LINE_BREAK);
};
