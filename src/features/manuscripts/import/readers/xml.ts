export const parseXml = (source: string): Element | null => {
  const root = new DOMParser().parseFromString(
    source,
    "application/xml",
  ).documentElement;
  return root && root.localName !== "parsererror" ? root : null;
};

export const childElements = (node: Element): Element[] =>
  Array.from(node.childNodes).filter(
    (child): child is Element => child.nodeType === 1,
  );

export const childNamed = (
  node: Element | null | undefined,
  name: string,
): Element | null =>
  node
    ? (childElements(node).find((child) => child.localName === name) ?? null)
    : null;

export const descendantsNamed = (
  node: Element | null | undefined,
  name: string,
): Element[] =>
  node ? Array.from(node.getElementsByTagNameNS("*", name)) : [];

/* Office prefixes its attributes (w:val, r:embed), and the prefix is up to whoever wrote the file. */
export const attributeOf = (
  node: Element | null | undefined,
  name: string,
): string | null =>
  node
    ? (Array.from(node.attributes).find(
        (attribute) => attribute.localName === name,
      )?.value ?? null)
    : null;

export const numberAttribute = (
  node: Element | null | undefined,
  name: string,
): number | null => {
  const value = attributeOf(node, name);
  if (value === null) return null;
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : null;
};

/* Newer drawing features are stored twice. Reading only the first version keeps text and pictures from doubling. */
export const alternateChildren = (alternate: Element): Element[] => {
  const version =
    childNamed(alternate, "Choice") ?? childNamed(alternate, "Fallback");
  return version ? childElements(version) : [];
};
