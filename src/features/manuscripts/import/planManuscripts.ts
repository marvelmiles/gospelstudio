import type { Manuscript, ManuscriptFormat, Theme } from "../../../types";
import { SERMON_COLLECTION } from "../../../data/collections";
import { now, uid } from "../../../lib/id";
import { clampLinesPerSlide } from "../../../lib/manuscript/format";
import { defaultMaxLines, parseManuscript } from "../../../lib/parser";
import { resolveStyle } from "../../../lib/resolve";
import { MAX_NAME_LENGTH } from "../../../lib/validation";
import { composeText } from "./composeText";
import { planPictures, type PicturePlan } from "./planPictures";
import type { SourceDocument } from "./sourceDocument";
import { splitDocument, type ManuscriptSegment } from "./splitDocument";

/** A manuscript ready to save, except that its pictures are not in the library yet. */
export interface ManuscriptPlan extends Omit<PicturePlan, "slides"> {
  manuscript: Manuscript;
}

interface PlanOptions {
  format: ManuscriptFormat;
  theme: Theme;
  fallbackTitle: string;
}

const shorten = (title: string): string =>
  title.length > MAX_NAME_LENGTH
    ? `${title.slice(0, MAX_NAME_LENGTH - 1).trimEnd()}…`
    : title;

const hasWords = (segment: ManuscriptSegment): boolean =>
  segment.blocks.some((block) => block.lines.length > 0);

const planSegment = (
  segment: ManuscriptSegment,
  document: SourceDocument,
  fallbackTitle: string,
  { format, theme }: PlanOptions,
): ManuscriptPlan => {
  const style = resolveStyle(undefined, undefined, theme);
  const maxLines = clampLinesPerSlide(defaultMaxLines(style), format);
  const body = composeText(segment, format);
  const parsed = parseManuscript(body, { maxLines, format, style });
  const showsWords =
    hasWords(segment) || (format === "sermon" && Boolean(segment.title));
  const { slides, ...pictures } = planPictures(
    showsWords ? parsed.slides : [],
    segment,
    document,
  );
  const timestamp = now();
  return {
    ...pictures,
    manuscript: {
      id: uid(),
      title: shorten(parsed.title || segment.title || fallbackTitle),
      author: parsed.author ?? "",
      collection:
        parsed.collection ??
        (format === "sermon" ? SERMON_COLLECTION : "Hymns"),
      defaultThemeId: theme.id,
      defaultBackgroundId: "",
      defaultAudioId: null,
      body,
      maxLines,
      format,
      createdAt: timestamp,
      updatedAt: timestamp,
      deleted: false,
      builtIn: false,
      style: {},
      slides: slides.length ? slides : parsed.slides,
    },
  };
};

export const planManuscripts = (
  document: SourceDocument,
  options: PlanOptions,
): ManuscriptPlan[] => {
  const segments = splitDocument(document, options.format);
  return segments.map((segment, index) =>
    planSegment(
      segment,
      document,
      segments.length > 1
        ? `${options.fallbackTitle} ${index + 1}`
        : options.fallbackTitle,
      options,
    ),
  );
};
