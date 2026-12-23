import { APP_NAME } from "../../../app.config";
import {
  ABOUT_STORY,
  ABOUT_STORY_TITLE,
} from "../../features/about/aboutStory";
import { FAQ_GROUPS } from "../../features/about/faqs";
import { PAGE_META, type PageName } from "../pageMeta";
import { APP_FEATURES } from "./appFacts";
import { escapeHtml } from "./html";

const STARTER_QUESTION_COUNT = 5;

const list = (items: string[]): string =>
  `<ul>${items.map((item) => `<li>${item}</li>`).join("")}</ul>`;

const pageLinks = (): string =>
  list(
    Object.values(PAGE_META).map(
      (meta) =>
        `<a href="${escapeHtml(meta.path)}">${escapeHtml(meta.heading)}</a>`,
    ),
  );

const questions = (
  faqs: { question: string; answer: string }[],
  heading: "h3" | "h4",
): string =>
  faqs
    .map(
      (faq) =>
        `<${heading}>${escapeHtml(faq.question)}</${heading}><p>${escapeHtml(faq.answer)}</p>`,
    )
    .join("");

const allQuestions = (): string =>
  FAQ_GROUPS.map(
    (group) =>
      `<section><h2>${escapeHtml(group.title)}</h2>${questions(group.faqs, "h3")}</section>`,
  ).join("");

const starterQuestions = (): string =>
  `<section><h2>Common questions</h2>${questions(
    FAQ_GROUPS[0].faqs.slice(0, STARTER_QUESTION_COUNT),
    "h3",
  )}<p><a href="${escapeHtml(PAGE_META.help.path)}">See every question and answer</a></p></section>`;

const bodyOf = (page: PageName): string => {
  if (page === "help")
    return `<section><h2>${escapeHtml(ABOUT_STORY_TITLE)}</h2>${ABOUT_STORY.map((paragraph) => `<p>${escapeHtml(paragraph)}</p>`).join("")}</section>${allQuestions()}`;
  if (page === "home")
    return `<section><h2>What ${escapeHtml(APP_NAME)} does</h2>${list(APP_FEATURES.map(escapeHtml))}</section>${starterQuestions()}`;
  return "";
};

/*
 * Readable text built into each page's HTML for search engines and link previews that do not run
 * JavaScript. While the app downloads, people see only the app icon over it (the splash in
 * index.html), and the app replaces both as soon as it starts. Projector windows show neither.
 */
export const pageTextFor = (page: PageName): string => {
  const meta = PAGE_META[page];
  return [
    `<div id="page-text">`,
    `<header><a href="/"><img src="/favicon.svg" alt="" width="28" height="28">${escapeHtml(APP_NAME)}</a></header>`,
    `<main><h1>${escapeHtml(meta.heading)}</h1><p>${escapeHtml(meta.description)}</p>`,
    bodyOf(page),
    `<nav aria-label="Pages"><h2>Explore ${escapeHtml(APP_NAME)}</h2>${pageLinks()}</nav></main>`,
    `<footer><p>${escapeHtml(APP_NAME)}, also written Gospel Studio, is church presentation and live streaming software that runs in your web browser.</p></footer>`,
    `</div>`,
  ].join("");
};
