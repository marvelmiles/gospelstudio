import { APP_DESCRIPTION, APP_NAME } from "../../../app.config";
import {
  CHARGE_CURRENCY,
  PUBLIC_PLAN_LIST,
} from "../../contracts/billingContract";
import { FAQ_GROUPS } from "../../features/about/faqs";
import { PAGE_META, pageUrl, type PageName } from "../pageMeta";
import { APP_ALTERNATE_NAMES, APP_FEATURES } from "./appFacts";

type JsonLd = Record<string, unknown>;

const dollars = (cents: number): string => (cents / 100).toFixed(2);

const siteNodes = (origin: string): JsonLd[] => {
  const home = pageUrl(PAGE_META.home, origin);
  const monthlyPrices = PUBLIC_PLAN_LIST.map((plan) => plan.prices.month);
  return [
    {
      "@type": "Organization",
      "@id": `${home}#organization`,
      name: APP_NAME,
      alternateName: APP_ALTERNATE_NAMES,
      url: home,
      logo: `${origin}/icon-512.png`,
    },
    {
      "@type": "WebSite",
      "@id": `${home}#website`,
      name: APP_NAME,
      alternateName: APP_ALTERNATE_NAMES,
      url: home,
      inLanguage: "en",
      publisher: { "@id": `${home}#organization` },
    },
    {
      "@type": "WebApplication",
      "@id": `${home}#app`,
      name: APP_NAME,
      alternateName: APP_ALTERNATE_NAMES,
      url: home,
      description: APP_DESCRIPTION,
      applicationCategory: "MultimediaApplication",
      applicationSubCategory: "Church presentation software",
      operatingSystem: "Windows, macOS, Linux, ChromeOS, Android, iOS",
      browserRequirements: "Requires a modern web browser",
      inLanguage: "en",
      image: `${origin}/icon-512.png`,
      screenshot: `${origin}/link-preview.jpg`,
      featureList: APP_FEATURES,
      isAccessibleForFree: true,
      publisher: { "@id": `${home}#organization` },
      offers: {
        "@type": "AggregateOffer",
        priceCurrency: CHARGE_CURRENCY,
        lowPrice: dollars(Math.min(...monthlyPrices)),
        highPrice: dollars(Math.max(...monthlyPrices)),
        offerCount: monthlyPrices.length,
      },
    },
  ];
};

const faqNode = (): JsonLd => ({
  mainEntity: FAQ_GROUPS.flatMap((group) =>
    group.faqs.map((faq) => ({
      "@type": "Question",
      name: faq.question,
      acceptedAnswer: { "@type": "Answer", text: faq.answer },
    })),
  ),
});

const pageNodes = (page: PageName, origin: string): JsonLd[] => {
  const meta = PAGE_META[page];
  const home = pageUrl(PAGE_META.home, origin);
  const url = pageUrl(meta, origin);
  const webPage: JsonLd = {
    "@type": page === "help" ? "FAQPage" : "WebPage",
    "@id": `${url}#webpage`,
    url,
    name: meta.title,
    description: meta.description,
    inLanguage: "en",
    isPartOf: { "@id": `${home}#website` },
    about: { "@id": `${home}#app` },
    ...(page === "help" ? faqNode() : {}),
  };
  if (page === "home") return [webPage];
  return [
    webPage,
    {
      "@type": "BreadcrumbList",
      itemListElement: [
        { "@type": "ListItem", position: 1, name: APP_NAME, item: home },
        { "@type": "ListItem", position: 2, name: meta.heading, item: url },
      ],
    },
  ];
};

/* What the page is, for search engines, as JSON-LD that is safe to put inside a script element. */
export const structuredDataFor = (page: PageName, origin: string): string =>
  JSON.stringify({
    "@context": "https://schema.org",
    "@graph": [...siteNodes(origin), ...pageNodes(page, origin)],
  }).replace(/</g, "\\u003c");
