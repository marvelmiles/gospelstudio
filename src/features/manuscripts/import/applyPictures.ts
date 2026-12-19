import type { Manuscript, Slide } from "../../../types";
import { DEFAULT_BACKGROUND_IMAGE_SETTINGS } from "../../../lib/media";
import { normalizeSlideMedia } from "../../../lib/slideMedia";
import type { ManuscriptPlan } from "./planManuscripts";

export interface StoredPicture {
  mediaId: string;
  backgroundId: string;
}

const FULL_SLIDE = { x: 0, y: 0, width: 100, height: 100 };

const hasWords = (slide: Slide): boolean =>
  slide.lines.length > 0 || Boolean(slide.textBoxes?.length);

/* A slide that is only a picture shows all of it. Behind words the picture fills the screen and is dimmed so they stay readable. */
const withPicture = (slide: Slide, picture: StoredPicture): Slide =>
  hasWords(slide)
    ? {
        ...slide,
        overrides: {
          ...slide.overrides,
          backgroundId: picture.backgroundId,
          backgroundImage: { ...DEFAULT_BACKGROUND_IMAGE_SETTINGS },
        },
      }
    : {
        ...slide,
        media: [
          normalizeSlideMedia({
            kind: "image",
            mediaId: picture.mediaId,
            frame: FULL_SLIDE,
            radius: 0,
            image: { fit: "contain" },
          }),
        ],
      };

export const pictureIdsOf = ({
  sharedPicture,
  slidePictures,
}: ManuscriptPlan): string[] => [
  ...new Set([
    ...(sharedPicture ? [sharedPicture] : []),
    ...slidePictures.values(),
  ]),
];

export const applyPictures = (
  { manuscript, sharedPicture, slidePictures }: ManuscriptPlan,
  stored: ReadonlyMap<string, StoredPicture>,
): Manuscript => {
  const shared = sharedPicture ? stored.get(sharedPicture) : undefined;
  if (shared)
    return {
      ...manuscript,
      defaultBackgroundId: shared.backgroundId,
      defaultBackgroundImage: { ...DEFAULT_BACKGROUND_IMAGE_SETTINGS },
    };
  return {
    ...manuscript,
    slides: manuscript.slides.map((slide) => {
      const picture = stored.get(slidePictures.get(slide.id) ?? "");
      return picture ? withPicture(slide, picture) : slide;
    }),
  };
};
