import { listMarker } from "./listMarkers";
import { attributeOf, childElements, childNamed, numberAttribute } from "./xml";

interface NumberingLevel {
  format: string;
  start: number;
}

interface NumberingList {
  definitionId: string;
  levels: Map<number, NumberingLevel>;
  restarts: Map<number, number>;
}

const childrenNamed = (node: Element, name: string): Element[] =>
  childElements(node).filter((child) => child.localName === name);

const readLevels = (definition: Element): Map<number, NumberingLevel> =>
  new Map(
    childrenNamed(definition, "lvl").map((level) => [
      numberAttribute(level, "ilvl") ?? 0,
      {
        format: attributeOf(childNamed(level, "numFmt"), "val") ?? "decimal",
        start: numberAttribute(childNamed(level, "start"), "val") ?? 1,
      },
    ]),
  );

const readLists = (root: Element | null): Map<string, NumberingList> => {
  if (!root) return new Map();
  const definitions = new Map(
    childrenNamed(root, "abstractNum").map((definition) => [
      attributeOf(definition, "abstractNumId") ?? "",
      readLevels(definition),
    ]),
  );
  return new Map(
    childrenNamed(root, "num").map((list) => {
      const definitionId =
        attributeOf(childNamed(list, "abstractNumId"), "val") ?? "";
      const restarts = new Map<number, number>();
      for (const override of childrenNamed(list, "lvlOverride")) {
        const start = numberAttribute(
          childNamed(override, "startOverride"),
          "val",
        );
        if (start !== null)
          restarts.set(numberAttribute(override, "ilvl") ?? 0, start);
      }
      return [
        attributeOf(list, "numId") ?? "",
        {
          definitionId,
          levels: definitions.get(definitionId) ?? new Map(),
          restarts,
        },
      ];
    }),
  );
};

export type NextMarker = (listId: string, level: number) => string | null;

/* Word stores "1.", "2." as list settings and not as text, so the numbers are counted here the way Word counts them. */
export const createWordNumbering = (root: Element | null): NextMarker => {
  const lists = readLists(root);
  const counters = new Map<string, Map<number, number>>();
  const restarted = new Set<string>();

  return (listId, level) => {
    const list = lists.get(listId);
    const settings = list?.levels.get(level);
    if (!list || !settings) return null;

    const counts = counters.get(list.definitionId) ?? new Map<number, number>();
    counters.set(list.definitionId, counts);

    const restartAt = list.restarts.get(level);
    const restartKey = `${listId}:${level}`;
    const current = counts.get(level);
    let value = current === undefined ? settings.start : current + 1;
    if (restartAt !== undefined && !restarted.has(restartKey)) {
      restarted.add(restartKey);
      value = restartAt;
    }
    counts.set(level, value);
    for (const deeper of counts.keys())
      if (deeper > level) counts.delete(deeper);

    return listMarker(settings.format, value);
  };
};
