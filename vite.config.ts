import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { defineConfig, type Plugin, type ViteDevServer } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import { VitePWA } from "vite-plugin-pwa";
import { APP_INSTALL_NAME, APP_NAME } from "./app.config";
import { APP_ORIGIN_PLACEHOLDER } from "./src/lib/appOrigin";
import { checkBuildEnv, formatBuildEnvErrors } from "./src/lib/buildEnvCheck";
import { PAGE_META, pageUrl, type PageName } from "./src/lib/pageMeta";
import { appIconLoaderSvg } from "./src/lib/appIconArt";
import { PROJECTION_PATHS } from "./src/lib/projectionPaths";
import { escapeHtml } from "./src/lib/seo/html";
import { pageTextFor } from "./src/lib/seo/pageText";
import { sitemapXml } from "./src/lib/seo/sitemap";
import { structuredDataFor } from "./src/lib/seo/structuredData";

const { version } = JSON.parse(
  readFileSync(new URL("./package.json", import.meta.url), "utf-8"),
) as { version: string };

const devServerOrigin = (server: ViteDevServer): string => {
  const localUrl = server.resolvedUrls?.local[0];
  return localUrl ? new URL(localUrl).origin : APP_ORIGIN_PLACEHOLDER;
};

const fillPlaceholders = (
  html: string,
  values: Record<string, string>,
): string =>
  html.replace(
    /\{\{([A-Z_]+)\}\}/g,
    (match, key: string) => values[key] ?? match,
  );

/* The same size as the loader the app shows next, so the icon keeps its size when the app starts. */
const SPLASH_ICON_SIZE = 56;

const identityPlaceholders = (origin: string): Record<string, string> => ({
  APP_NAME,
  APP_ORIGIN: escapeHtml(origin),
  PROJECTION_PATHS: JSON.stringify(PROJECTION_PATHS),
  APP_SPLASH_ICON: appIconLoaderSvg(SPLASH_ICON_SIZE, "app-splash-blades"),
});

const pagePlaceholders = (
  page: PageName,
  origin: string,
): Record<string, string> => {
  const meta = PAGE_META[page];
  return {
    PAGE_TITLE: escapeHtml(meta.title),
    PAGE_DESCRIPTION: escapeHtml(meta.description),
    PAGE_URL: escapeHtml(pageUrl(meta, origin)),
    STRUCTURED_DATA: structuredDataFor(page, origin),
    PAGE_TEXT: pageTextFor(page),
  };
};

const PAGE_NAMES = Object.keys(PAGE_META) as PageName[];

const pageHtmlFileName = (page: PageName): string =>
  `${PAGE_META[page].path.slice(1)}.html`;

const appHtmlIdentity = (): Plugin => ({
  name: "app-html-identity",
  enforce: "post",
  transformIndexHtml: {
    order: "pre",
    handler: (html, { server }) => {
      if (!server)
        return fillPlaceholders(
          html,
          identityPlaceholders(APP_ORIGIN_PLACEHOLDER),
        );
      const origin = devServerOrigin(server);
      return fillPlaceholders(html, {
        ...identityPlaceholders(origin),
        ...pagePlaceholders("home", origin),
      });
    },
  },
  generateBundle(_options, bundle) {
    const index = bundle["index.html"];
    if (index?.type !== "asset") return;
    const template = String(index.source);
    for (const page of PAGE_NAMES) {
      const source = fillPlaceholders(
        template,
        pagePlaceholders(page, APP_ORIGIN_PLACEHOLDER),
      );
      if (page === "home") index.source = source;
      else
        this.emitFile({
          type: "asset",
          fileName: pageHtmlFileName(page),
          source,
        });
    }
    this.emitFile({
      type: "asset",
      fileName: "sitemap.xml",
      source: sitemapXml(APP_ORIGIN_PLACEHOLDER, new Date()),
    });
  },
});

const buildEnvironmentCheck = (): Plugin => ({
  name: "build-environment-check",
  apply: "build",
  configResolved({ env, logger }) {
    const { errors, warnings } = checkBuildEnv(env);
    for (const warning of warnings) logger.warn(warning);
    if (errors.length > 0) throw new Error(formatBuildEnvErrors(errors));
  },
});

export default defineConfig({
  define: {
    __APP_VERSION__: JSON.stringify(version),
  },
  resolve: {
    alias: {
      "@": fileURLToPath(new URL("./src", import.meta.url)),
    },
  },
  json: {
    stringify: true,
  },
  plugins: [
    buildEnvironmentCheck(),
    react(),
    tailwindcss(),
    appHtmlIdentity(),
    VitePWA({
      registerType: "prompt",
      injectRegister: false,
      includeAssets: [
        "favicon.svg",
        "icon.svg",
        "robots.txt",
        "icon-192.png",
        "icon-512.png",
        "icon-maskable-512.png",
        "apple-touch-icon.png",
      ],
      manifest: {
        name: APP_INSTALL_NAME,
        short_name: APP_NAME,
        description:
          "Present songs, Bible passages, images and videos live, installable and offline-ready.",
        lang: "en",
        dir: "ltr",
        theme_color: "#161719",
        background_color: "#161719",
        display: "standalone",
        orientation: "any",
        start_url: "/",
        scope: "/",
        categories: ["productivity", "utilities", "education", "music"],
        shortcuts: [
          { name: "Manuscripts", url: "/manuscripts" },
          { name: "Bible", url: "/bible" },
          { name: "Studio", url: "/studio" },
          { name: "Share camera", url: "/camera" },
        ],
        icons: [
          {
            src: "/icon-192.png",
            sizes: "192x192",
            type: "image/png",
            purpose: "any",
          },
          {
            src: "/icon-512.png",
            sizes: "512x512",
            type: "image/png",
            purpose: "any",
          },
          {
            src: "/icon-maskable-512.png",
            sizes: "512x512",
            type: "image/png",
            purpose: "maskable",
          },
          {
            src: "/icon.svg",
            sizes: "any",
            type: "image/svg+xml",
            purpose: "any",
          },
        ],
      },
      workbox: {
        globPatterns: ["**/*.{js,css,html,svg,png,woff,woff2,wasm}"],
        maximumFileSizeToCacheInBytes: 5 * 1024 * 1024,
        cleanupOutdatedCaches: true,
        clientsClaim: true,
        navigateFallback: "index.html",
        /* Files for search engines open as themselves, not as the app, when visited in a browser. */
        navigateFallbackDenylist: [/^\/(sitemap\.xml|robots\.txt)$/],
        runtimeCaching: [
          {
            urlPattern: ({ url }) =>
              url.pathname.startsWith("/assets/images/") ||
              url.pathname.startsWith("/assets/videos/") ||
              url.pathname.startsWith("/assets/sounds/"),
            handler: "CacheFirst",
            options: {
              cacheName: "background-assets",
              rangeRequests: true,
              cacheableResponse: { statuses: [200] },
            },
          },
        ],
      },
      devOptions: {
        enabled: true,
        type: "module",
        navigateFallback: "index.html",
        suppressWarnings: true,
      },
    }),
  ],
});
