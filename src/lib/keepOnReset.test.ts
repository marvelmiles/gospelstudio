import { describe, expect, it } from "vitest";
import type {
  Background,
  Manuscript,
  MediaItem,
  ScripturePassage,
  Theme,
} from "../types";
import {
  KEEP_ON_RESET_LIMITS,
  canKeep,
  chooseKept,
  keepLimitFor,
  keptCount,
  keptNames,
  survivingAfterReset,
  type KeepableLibrary,
} from "./keepOnReset";

const STAMP = "2026-12-23T00:00:00.000Z";

const manuscript = (id: string, extra: Partial<Manuscript> = {}) =>
  ({
    id,
    title: id,
    slides: [],
    defaultThemeId: "classic",
    createdAt: STAMP,
    updatedAt: STAMP,
    ...extra,
  }) as Manuscript;

const passage = (id: string, extra: Partial<ScripturePassage> = {}) =>
  ({
    id,
    title: id,
    slides: [],
    verses: [],
    defaultThemeId: "mine",
    defaultBackgroundId: "my-background",
    createdAt: STAMP,
    updatedAt: STAMP,
    ...extra,
  }) as ScripturePassage;

const theme = (id: string, extra: Partial<Theme> = {}) =>
  ({ id, name: id, backgroundId: "plain", ...extra }) as Theme;

const picture = (id: string, extra: Partial<MediaItem> = {}): MediaItem => ({
  id,
  kind: "image",
  name: id,
  size: 10,
  createdAt: STAMP,
  updatedAt: STAMP,
  ...extra,
});

const library = (parts: Partial<KeepableLibrary>): KeepableLibrary => ({
  manuscripts: [],
  themes: [],
  scriptures: [],
  media: [],
  productions: [],
  ...parts,
});

describe("keep on reset limits", () => {
  it("gives the Free plan and signed-out use 5, and more on paid plans", () => {
    expect(keepLimitFor(null)).toBe(5);
    expect(keepLimitFor(undefined)).toBe(5);
    expect(keepLimitFor("free")).toBe(5);
    expect(keepLimitFor("church")).toBeGreaterThan(5);
    expect(keepLimitFor("churchPro")).toBeGreaterThan(keepLimitFor("church"));
    expect(keepLimitFor("ministry")).toBeGreaterThan(keepLimitFor("churchPro"));
    expect(KEEP_ON_RESET_LIMITS.test).toBe(KEEP_ON_RESET_LIMITS.church);
  });

  it("never keeps built-in, deleted or unsaved items", () => {
    expect(canKeep({})).toBe(true);
    expect(canKeep({ builtIn: true })).toBe(false);
    expect(canKeep({ deleted: true })).toBe(false);
    expect(canKeep({ quick: true })).toBe(false);
  });
});

describe("counting what is kept", () => {
  const everything = library({
    manuscripts: [
      manuscript("Sermon", { keepOnReset: true }),
      manuscript("Draft"),
    ],
    themes: [theme("Mine", { keepOnReset: true })],
    scriptures: [
      passage("John 3", { keepOnReset: true }),
      passage("Quick", { keepOnReset: true, quick: true }),
    ],
    media: [picture("Logo", { keepOnReset: true })],
    productions: [{ id: "p1", name: "Sunday", keepOnReset: true }],
  });

  it("adds up every kind together", () => {
    expect(keptCount(everything)).toBe(5);
    expect(keptNames(everything)).toEqual([
      "Mine",
      "Sermon",
      "John 3",
      "Logo",
      "Sunday",
    ]);
  });

  it("keeps themes first when more is kept than the plan allows", () => {
    const kept = chooseKept(everything, 2);
    expect(kept.themes.map((t) => t.id)).toEqual(["Mine"]);
    expect(kept.manuscripts.map((m) => m.id)).toEqual(["Sermon"]);
    expect(kept.scriptures).toEqual([]);
    expect(kept.media).toEqual([]);
    expect(kept.productionIds).toEqual([]);
  });
});

describe("what survives a reset", () => {
  const plain = { id: "plain", name: "Plain" } as Background;
  const builtIn = theme("classic", { builtIn: true });

  it("keeps passages, pictures and productions, and points passages at built-in looks", () => {
    const survivors = survivingAfterReset({
      library: library({
        scriptures: [passage("John 3", { keepOnReset: true }), passage("Old")],
        media: [picture("Logo", { keepOnReset: true }), picture("Photo")],
        productions: [
          { id: "p1", name: "Sunday", keepOnReset: true },
          { id: "p2", name: "Rehearsal" },
        ],
      }),
      limit: 5,
      seedManuscripts: [manuscript("Welcome", { builtIn: true })],
      builtInThemes: [builtIn],
      builtInBackgrounds: [plain],
      builtInAudio: [],
      defaultThemeId: "classic",
    });

    expect(survivors.scriptures).toHaveLength(1);
    expect(survivors.scriptures[0]).toMatchObject({
      id: "John 3",
      defaultThemeId: "classic",
      defaultBackgroundId: "",
    });
    expect(survivors.media.map((item) => item.id)).toEqual(["Logo"]);
    expect(survivors.productionIds).toEqual(["p1"]);
    expect(survivors.manuscripts.map((m) => m.id)).toEqual(["Welcome"]);
    expect(survivors.keptTotal).toBe(3);
  });
});
