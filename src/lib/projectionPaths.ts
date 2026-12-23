import routes from "../routes";

/* Windows that show the big screen itself. They never show page text, update prompts or analytics. */
export const PROJECTION_PATHS: readonly string[] = [
  routes.presentWindow(),
  routes.studioWindow(),
  routes.studioPreview(),
];
