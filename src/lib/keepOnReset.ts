import type { PlanId } from "../contracts/billingContract";
import type {
  AudioItem,
  Background,
  Manuscript,
  MediaItem,
  ScripturePassage,
  SlideDeckDoc,
  Theme,
} from "../types";
import { NO_AUDIO_ID } from "./media";

/* How many items, of every kind together, can survive "Reset App to Defaults". Signed out counts as Free. */
export const KEEP_ON_RESET_LIMITS: Record<PlanId, number> = {
  free: 5,
  church: 15,
  churchPro: 25,
  ministry: 50,
  test: 15,
};

export const FREE_KEEP_LIMIT = KEEP_ON_RESET_LIMITS.free;

export const keepLimitFor = (plan: PlanId | null | undefined): number =>
  KEEP_ON_RESET_LIMITS[plan ?? "free"];

export type KeepableKind =
  "manuscript" | "theme" | "scripture" | "media" | "production";

export interface Keepable {
  keepOnReset?: boolean;
  builtIn?: boolean;
  deleted?: boolean;
  /* A passage shown straight from the Bible and never saved. */
  quick?: boolean;
}

interface KeepableProduction extends Keepable {
  id: string;
  name: string;
}

export interface KeepableLibrary {
  manuscripts: Manuscript[];
  themes: Theme[];
  scriptures: ScripturePassage[];
  media: MediaItem[];
  productions: KeepableProduction[];
}

export const canKeep = (item: Keepable): boolean =>
  !item.builtIn && !item.deleted && !item.quick;

const isKept = (item: Keepable): boolean =>
  Boolean(item.keepOnReset) && canKeep(item);

export const keptOf = <T extends Keepable>(items: T[]): T[] =>
  items.filter(isKept);

export const keptCount = (library: KeepableLibrary): number =>
  keptOf(library.themes).length +
  keptOf(library.manuscripts).length +
  keptOf(library.scriptures).length +
  keptOf(library.media).length +
  keptOf(library.productions).length;

export const keptNames = (library: KeepableLibrary): string[] => [
  ...keptOf(library.themes).map((theme) => theme.name),
  ...keptOf(library.manuscripts).map((manuscript) => manuscript.title),
  ...keptOf(library.scriptures).map((passage) => passage.title),
  ...keptOf(library.media).map((item) => item.name),
  ...keptOf(library.productions).map((production) => production.name),
];

export interface KeptChoice {
  themes: Theme[];
  manuscripts: Manuscript[];
  scriptures: ScripturePassage[];
  media: MediaItem[];
  productionIds: string[];
}

/* What survives when more is kept than the plan allows, such as after moving to a smaller plan. Themes come first because kept manuscripts and passages may use them. */
export const chooseKept = (
  library: KeepableLibrary,
  limit: number,
): KeptChoice => {
  let left = limit;
  const take = <T extends Keepable>(items: T[]): T[] => {
    const taken = keptOf(items).slice(0, Math.max(0, left));
    left -= taken.length;
    return taken;
  };
  return {
    themes: take(library.themes),
    manuscripts: take(library.manuscripts),
    scriptures: take(library.scriptures),
    media: take(library.media),
    productionIds: take(library.productions).map((production) => production.id),
  };
};

const audioSurvives = (
  id: string | null | undefined,
  audioIds: Set<string>,
): boolean => id === NO_AUDIO_ID || Boolean(id && audioIds.has(id));

interface SurvivingLooks {
  themeIds: Set<string>;
  backgroundIds: Set<string>;
  audioIds: Set<string>;
  defaultThemeId: string;
}

/* A kept manuscript or passage loses the custom theme, background and sound the reset removes, and falls back to the built-in ones. */
const rehomeKeptDeck = <T extends SlideDeckDoc>(
  deck: T,
  surviving: SurvivingLooks,
): T => {
  const themeOk = surviving.themeIds.has(deck.defaultThemeId);
  const slides = deck.slides.map((slide) => {
    const { backgroundId, audioId } = slide.overrides;
    const staleBackground =
      backgroundId && !surviving.backgroundIds.has(backgroundId);
    const staleAudio = audioId && !audioSurvives(audioId, surviving.audioIds);
    if (!staleBackground && !staleAudio) return slide;
    const overrides = { ...slide.overrides };
    if (staleBackground) delete overrides.backgroundId;
    if (staleAudio) delete overrides.audioId;
    return { ...slide, overrides };
  });

  return {
    ...deck,
    defaultThemeId: themeOk ? deck.defaultThemeId : surviving.defaultThemeId,
    defaultBackgroundId:
      deck.defaultBackgroundId &&
      surviving.backgroundIds.has(deck.defaultBackgroundId)
        ? deck.defaultBackgroundId
        : "",
    defaultAudioId: audioSurvives(deck.defaultAudioId, surviving.audioIds)
      ? deck.defaultAudioId
      : null,
    slides,
  };
};

const rehomeKeptTheme = (
  theme: Theme,
  surviving: {
    backgroundIds: Set<string>;
    audioIds: Set<string>;
    defaultBackgroundId: string;
  },
): Theme => ({
  ...theme,
  backgroundId: surviving.backgroundIds.has(theme.backgroundId)
    ? theme.backgroundId
    : surviving.defaultBackgroundId,
  defaultAudioId: audioSurvives(theme.defaultAudioId, surviving.audioIds)
    ? theme.defaultAudioId
    : null,
});

export interface SurvivingLibrary {
  manuscripts: Manuscript[];
  themes: Theme[];
  scriptures: ScripturePassage[];
  media: MediaItem[];
  productionIds: string[];
  keptTotal: number;
}

export const survivingAfterReset = (options: {
  library: KeepableLibrary;
  limit: number;
  seedManuscripts: Manuscript[];
  builtInThemes: Theme[];
  builtInBackgrounds: Background[];
  builtInAudio: AudioItem[];
  defaultThemeId: string;
}): SurvivingLibrary => {
  const kept = chooseKept(options.library, options.limit);
  const themes = [...options.builtInThemes, ...kept.themes];

  const backgroundIds = new Set(options.builtInBackgrounds.map((b) => b.id));
  const audioIds = new Set(options.builtInAudio.map((a) => a.id));
  const themeIds = new Set(themes.map((t) => t.id));
  const defaultBackgroundId =
    options.builtInThemes[0]?.backgroundId ||
    options.builtInBackgrounds[0]?.id ||
    "";
  const looks: SurvivingLooks = {
    themeIds,
    backgroundIds,
    audioIds,
    defaultThemeId: themeIds.has(options.defaultThemeId)
      ? options.defaultThemeId
      : options.builtInThemes[0]?.id || "",
  };

  const manuscripts = kept.manuscripts.map((manuscript) =>
    rehomeKeptDeck(manuscript, looks),
  );
  const scriptures = kept.scriptures.map((passage) =>
    rehomeKeptDeck(passage, looks),
  );
  const keptThemes = kept.themes.map((theme) =>
    rehomeKeptTheme(theme, { backgroundIds, audioIds, defaultBackgroundId }),
  );

  return {
    manuscripts: [...manuscripts, ...options.seedManuscripts],
    themes: [...options.builtInThemes, ...keptThemes],
    scriptures,
    media: kept.media,
    productionIds: kept.productionIds,
    keptTotal:
      keptThemes.length +
      manuscripts.length +
      scriptures.length +
      kept.media.length +
      kept.productionIds.length,
  };
};
