import { PAGE_META, pageUrl } from "../pageMeta";
import { escapeHtml } from "./html";

/* Lists every public page, with the day the site was built as the day it last changed. */
export const sitemapXml = (origin: string, builtOn: Date): string => {
  const lastModified = builtOn.toISOString().slice(0, 10);
  const urls = Object.values(PAGE_META)
    .map(
      (meta) =>
        `  <url>\n    <loc>${escapeHtml(pageUrl(meta, origin))}</loc>\n    <lastmod>${lastModified}</lastmod>\n  </url>`,
    )
    .join("\n");
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`;
};
