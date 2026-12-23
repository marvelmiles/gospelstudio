import { describe, expect, it } from "vitest";
import { FAQ_GROUPS } from "../../features/about/faqs";
import { PAGE_META, type PageName } from "../pageMeta";
import { pageTextFor } from "./pageText";
import { sitemapXml } from "./sitemap";
import { structuredDataFor } from "./structuredData";

const ORIGIN = "https://example.org";
const PAGES = Object.keys(PAGE_META) as PageName[];
const graphOf = (page: PageName) =>
  (
    JSON.parse(structuredDataFor(page, ORIGIN)) as {
      "@graph": Record<string, unknown>[];
    }
  )["@graph"];
const faqCount = FAQ_GROUPS.reduce(
  (total, group) => total + group.faqs.length,
  0,
);

describe("structuredDataFor", () => {
  it("names the site with the ways people spell it", () => {
    const site = graphOf("home").find((node) => node["@type"] === "WebSite");
    expect(site?.alternateName).toContain("Gospel Studio");
    expect(site?.url).toBe(`${ORIGIN}/`);
  });

  it("marks the help page as questions and answers, with every question", () => {
    const page = graphOf("help").find((node) => node["@type"] === "FAQPage");
    expect(page?.mainEntity).toHaveLength(faqCount);
  });

  it("gives other pages a trail back to the home page", () => {
    const trail = graphOf("bible").find(
      (node) => node["@type"] === "BreadcrumbList",
    );
    expect(trail).toBeDefined();
    expect(
      graphOf("home").some((node) => node["@type"] === "BreadcrumbList"),
    ).toBe(false);
  });

  it("can never close the script element it is put in", () => {
    for (const page of PAGES)
      expect(structuredDataFor(page, ORIGIN)).not.toContain("</");
  });
});

describe("pageTextFor", () => {
  it("gives every page one main heading and links to every page", () => {
    for (const page of PAGES) {
      const html = pageTextFor(page);
      expect(html.match(/<h1>/g)).toHaveLength(1);
      for (const meta of Object.values(PAGE_META))
        expect(html).toContain(`href="${meta.path}"`);
    }
  });

  it("shows every question on the help page", () => {
    expect(pageTextFor("help").match(/<h3>/g)).toHaveLength(faqCount);
  });

  it("escapes text so it cannot break the page", () => {
    expect(pageTextFor("help")).not.toMatch(
      /<(?!\/?(div|header|main|footer|nav|section|h[1-4]|p|ul|li|a|img|span)\b)/,
    );
  });
});

describe("sitemapXml", () => {
  it("lists every page with the day it was built", () => {
    const xml = sitemapXml(ORIGIN, new Date("2026-12-23T10:00:00Z"));
    expect(xml.match(/<url>/g)).toHaveLength(PAGES.length);
    expect(xml).toContain(`<loc>${ORIGIN}/help</loc>`);
    expect(xml).toContain("<lastmod>2026-12-23</lastmod>");
  });
});
