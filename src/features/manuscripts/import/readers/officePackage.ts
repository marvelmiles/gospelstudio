import { strFromU8, unzip, type Unzipped } from "fflate";
import { UnreadableDocumentError } from "../sourceDocument";
import { attributeOf, descendantsNamed, parseXml } from "./xml";

const MAX_PART_BYTES = 128 * 1024 * 1024;
const NEEDED_PART = /\.(?:xml|rels)$|\/media\//i;
const OLD_OFFICE_SIGNATURE = [0xd0, 0xcf, 0x11, 0xe0];

export interface OfficePackage {
  xml: (path: string) => Element | null;
  bytes: (path: string) => Uint8Array | null;
  /** Where each relationship id of a part points to, as a path inside the package. */
  relationships: (partPath: string) => Map<string, string>;
}

const unzipParts = (bytes: Uint8Array): Promise<Unzipped> =>
  new Promise((resolve, reject) =>
    unzip(
      bytes,
      {
        filter: ({ name, originalSize }) =>
          NEEDED_PART.test(name) && originalSize <= MAX_PART_BYTES,
      },
      (error, parts) => (error ? reject(error) : resolve(parts)),
    ),
  );

const resolveTarget = (partPath: string, target: string): string => {
  if (target.startsWith("/")) return target.slice(1);
  const segments = partPath.split("/").slice(0, -1);
  for (const segment of target.split("/")) {
    if (segment === "..") segments.pop();
    else if (segment !== ".") segments.push(segment);
  }
  return segments.join("/");
};

const relationshipsPathOf = (partPath: string): string => {
  const slash = partPath.lastIndexOf("/") + 1;
  return `${partPath.slice(0, slash)}_rels/${partPath.slice(slash)}.rels`;
};

export const openOfficePackage = async (
  bytes: Uint8Array,
): Promise<OfficePackage> => {
  if (OLD_OFFICE_SIGNATURE.every((byte, index) => bytes[index] === byte))
    throw new UnreadableDocumentError(
      "This file is locked with a password or saved in an old format. Save it again without a password and upload it.",
    );

  let parts: Unzipped;
  try {
    parts = await unzipParts(bytes);
  } catch {
    throw new UnreadableDocumentError(
      "This file is damaged and can't be opened.",
    );
  }

  const bytesOf = (path: string): Uint8Array | null => parts[path] ?? null;
  const parsed = new Map<string, Element | null>();
  const xml = (path: string): Element | null => {
    const known = parsed.get(path);
    if (known !== undefined) return known;
    const part = bytesOf(path);
    const root = part ? parseXml(strFromU8(part)) : null;
    parsed.set(path, root);
    return root;
  };

  return {
    bytes: bytesOf,
    xml,
    relationships: (partPath) =>
      new Map(
        descendantsNamed(
          xml(relationshipsPathOf(partPath)),
          "Relationship",
        ).flatMap((relationship) => {
          const id = attributeOf(relationship, "Id");
          const target = attributeOf(relationship, "Target");
          const isExternal =
            attributeOf(relationship, "TargetMode") === "External";
          return id && target && !isExternal
            ? [[id, resolveTarget(partPath, target)] as const]
            : [];
        }),
      ),
  };
};
