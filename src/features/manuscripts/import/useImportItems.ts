import { useEffect, useMemo, useRef, useState } from "react";
import type { ManuscriptFormat, Theme } from "../../../types";
import { DEFAULT_MANUSCRIPT_FORMAT } from "../../../lib/manuscript/format";
import { titleFromFileName } from "./importFiles";
import { planManuscripts, type ManuscriptPlan } from "./planManuscripts";
import { readDocument } from "./readDocument";
import { UnreadableDocumentError, type SourceDocument } from "./sourceDocument";

type ReadState =
  | { status: "waiting" | "reading" }
  | { status: "ready"; document: SourceDocument }
  | { status: "failed"; message: string };

interface ReadItem {
  id: number;
  file: File;
  format: ManuscriptFormat;
  read: ReadState;
}

export interface ImportItem extends ReadItem {
  plans: ManuscriptPlan[];
}

const DAMAGED_MESSAGE =
  "This file couldn't be read. It may be damaged or protected.";

const failureMessage = (error: unknown): string =>
  error instanceof UnreadableDocumentError ? error.message : DAMAGED_MESSAGE;

/* Splitting a hymn book takes a moment, so each document keeps its result per format. */
type PlansByFormat = Partial<Record<ManuscriptFormat, ManuscriptPlan[]>>;
const plansCache = new WeakMap<SourceDocument, PlansByFormat>();

const plansOf = ({ file, format, read }: ReadItem, theme: Theme) => {
  if (read.status !== "ready") return [];
  const cached = plansCache.get(read.document) ?? {};
  const plans =
    cached[format] ??
    planManuscripts(read.document, {
      format,
      theme,
      fallbackTitle: titleFromFileName(file.name),
    });
  plansCache.set(read.document, { ...cached, [format]: plans });
  return plans;
};

export const useImportItems = (files: File[], theme: Theme) => {
  const [items, setItems] = useState<ReadItem[]>(() =>
    files.map((file, id) => ({
      id,
      file,
      format: DEFAULT_MANUSCRIPT_FORMAT,
      read: { status: "waiting" },
    })),
  );
  const removedIds = useRef(new Set<number>());

  useEffect(() => {
    let isClosed = false;
    const setRead = (id: number, read: ReadState) => {
      if (!isClosed)
        setItems((current) =>
          current.map((item) => (item.id === id ? { ...item, read } : item)),
        );
    };
    /* One at a time, so a folder of large files never has to fit in memory twice. */
    const readAll = async () => {
      for (const [id, file] of files.entries()) {
        if (isClosed) return;
        if (removedIds.current.has(id)) continue;
        setRead(id, { status: "reading" });
        try {
          const document = await readDocument(file);
          setRead(id, { status: "ready", document });
        } catch (error) {
          setRead(id, { status: "failed", message: failureMessage(error) });
        }
      }
    };
    void readAll();
    return () => {
      isClosed = true;
    };
  }, [files]);

  const planned = useMemo<ImportItem[]>(
    () => items.map((item) => ({ ...item, plans: plansOf(item, theme) })),
    [items, theme],
  );

  return {
    items: planned,
    setFormat: (id: number, format: ManuscriptFormat) =>
      setItems((current) =>
        current.map((item) => (item.id === id ? { ...item, format } : item)),
      ),
    setAllFormats: (format: ManuscriptFormat) =>
      setItems((current) => current.map((item) => ({ ...item, format }))),
    remove: (id: number) => {
      removedIds.current.add(id);
      setItems((current) => current.filter((item) => item.id !== id));
    },
  };
};
