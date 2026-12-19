import { attributeOf, childElements, childNamed, numberAttribute } from "./xml";

interface WordStyle {
  heading: number | null;
  bold: boolean;
  size: number | null;
  listId: string | null;
  listLevel: number;
}

export interface WordStyles {
  of: (styleId: string | null) => WordStyle;
}

const HEADING_NAME = /^heading (\d)$/i;

const headingOf = (name: string): number | null => {
  if (/^title$/i.test(name)) return 0;
  const match = name.match(HEADING_NAME);
  return match ? Number(match[1]) : null;
};

export const readWordStyles = (root: Element | null): WordStyles => {
  const defaults = childNamed(
    childNamed(childNamed(root, "docDefaults"), "rPrDefault"),
    "rPr",
  );
  const plain: WordStyle = {
    heading: null,
    bold: false,
    size: numberAttribute(childNamed(defaults, "sz"), "val"),
    listId: null,
    listLevel: 0,
  };
  const nodes = new Map<string, Element>();
  let normalId: string | null = null;
  for (const node of root ? childElements(root) : []) {
    const id = attributeOf(node, "styleId");
    if (node.localName !== "style" || !id) continue;
    nodes.set(id, node);
    if (
      attributeOf(node, "type") === "paragraph" &&
      attributeOf(node, "default") === "1"
    )
      normalId = id;
  }

  const resolved = new Map<string, WordStyle>();
  const resolve = (id: string | null): WordStyle => {
    const node = id ? nodes.get(id) : undefined;
    if (!id || !node) return plain;
    const known = resolved.get(id);
    if (known) return known;
    /* Stored first so a style that is based on itself ends the search. */
    resolved.set(id, plain);
    const parent = resolve(attributeOf(childNamed(node, "basedOn"), "val"));
    const look = childNamed(node, "rPr");
    const list = childNamed(childNamed(node, "pPr"), "numPr");
    const bold = childNamed(look, "b");
    const style: WordStyle = {
      heading:
        headingOf(attributeOf(childNamed(node, "name"), "val") ?? "") ??
        parent.heading,
      bold: bold ? attributeOf(bold, "val") !== "0" : parent.bold,
      size: numberAttribute(childNamed(look, "sz"), "val") ?? parent.size,
      listId: attributeOf(childNamed(list, "numId"), "val") ?? parent.listId,
      listLevel:
        numberAttribute(childNamed(list, "ilvl"), "val") ?? parent.listLevel,
    };
    resolved.set(id, style);
    return style;
  };

  return { of: (styleId) => resolve(styleId ?? normalId) };
};
