import { useEffect, useState } from "react";
import { useLocation } from "react-router-dom";

/* The section nearest the top of the screen, so the side list can show where the reader is. */
export const useActiveSection = (ids: string[]): string => {
  const [active, setActive] = useState(ids[0] ?? "");

  useEffect(() => {
    if (typeof IntersectionObserver === "undefined") return;
    const visible = new Map<string, boolean>();
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries)
          visible.set(entry.target.id, entry.isIntersecting);
        const first = ids.find((id) => visible.get(id));
        if (first) setActive(first);
      },
      /* A section counts once its top passes the upper third of the screen. */
      { rootMargin: "-80px 0px -65% 0px" },
    );
    for (const id of ids) {
      const element = document.getElementById(id);
      if (element) observer.observe(element);
    }
    return () => observer.disconnect();
  }, [ids]);

  return active;
};

/* Opens the page at the section its link names, such as /terms#billing. */
export const useScrollToHash = (): void => {
  const { hash } = useLocation();

  useEffect(() => {
    if (!hash) return;
    document
      .getElementById(decodeURIComponent(hash.slice(1)))
      ?.scrollIntoView({ block: "start" });
  }, [hash]);
};
