import { APP_CATEGORY, APP_NAME } from "../../app.config";
import routes from "../routes";
import { appUrl } from "./appOrigin";

export interface PageMeta {
  path: string;
  title: string;
  /* The page's main heading in the text built into its HTML, in the words people search with. */
  heading: string;
  description: string;
}

const modulePage = (
  path: string,
  name: string,
  heading: string,
  description: string,
): PageMeta => ({
  path,
  title: `${name} · ${APP_NAME} | ${APP_CATEGORY} Software`,
  heading,
  description,
});

export const PAGE_META = {
  home: {
    path: routes.home(),
    title: `${APP_NAME} | ${APP_CATEGORY} App and Worship Slides`,
    heading: `${APP_NAME}: the church app for worship slides, Bible verses and live cameras`,
    description: `${APP_NAME} (Gospel Studio) is a church app for song lyrics, hymns, Bible verses, sermons, videos and live cameras on any projector or TV. Free to start, works offline.`,
  },
  manuscripts: modulePage(
    routes.manuscripts(),
    "Manuscripts",
    "Turn song lyrics, hymns and sermon notes into slides",
    "Paste song lyrics, hymns or a sermon outline and get clean slides, ready to show on a projector or TV.",
  ),
  bible: modulePage(
    routes.bible(),
    "Bible",
    "Show Bible verses on the big screen",
    "Find any verse in the King James or American Standard Version and put it on the big screen in seconds, even without internet.",
  ),
  images: modulePage(
    routes.images(),
    "Images",
    "Show church pictures on the big screen",
    "Keep your church pictures in one place and show them full screen or behind your song lyrics and Bible verses.",
  ),
  videos: modulePage(
    routes.videos(),
    "Videos",
    "Play church videos and moving backgrounds",
    "Play videos on the big screen, trim them, and use them as moving backgrounds behind your slides.",
  ),
  themes: modulePage(
    routes.themes(),
    "Themes",
    "Worship slide themes for songs and Bible verses",
    "Save a look once, with fonts, colors, backgrounds and slide animations, and use it on every song and Bible passage.",
  ),
  studio: modulePage(
    routes.studio(),
    "Studio",
    "Live cameras, lyrics and Bible verses on one screen",
    "Put a live camera, Bible verses, song lyrics, pictures and captions on the big screen together, and switch layouts with one click.",
  ),
  camera: modulePage(
    routes.cameraShare(),
    "Camera",
    "Use a phone as a live church camera",
    "Turn a phone or laptop into a live camera for the Studio. Pair it over WiFi in one tap, or with a code when there is no internet.",
  ),
  share: modulePage(
    routes.share(),
    "Share",
    "Send songs and slides between church devices",
    "Send songs, Bible passages, studio productions, pictures and videos straight to another device on the same WiFi, with no cables or uploads.",
  ),
  help: modulePage(
    routes.help(),
    "Help",
    `${APP_NAME} help and questions`,
    `Answers to common questions about ${APP_NAME}: getting started, turning lyrics into slides, showing Bible verses, presenting on a projector, the Studio, live cameras, streaming and your data.`,
  ),
  pricing: modulePage(
    routes.pricing(),
    "Pricing",
    `${APP_NAME} plans and pricing`,
    `Start free and present without paying. Compare the ${APP_NAME} plans for live streaming hours, storage and devices.`,
  ),
} satisfies Record<string, PageMeta>;

export type PageName = keyof typeof PAGE_META;

export const pageUrl = (meta: PageMeta, origin?: string): string =>
  appUrl(meta.path, origin);
