/*
 * The app icon drawn as an SVG in a 512 by 512 box: a ring that stays still around three blades
 * that turn when it shows loading. The in-app loader and the splash shown before the app starts
 * both draw it from here.
 */

export const APP_ICON_VIEW_BOX = "0 0 512 512";

export const APP_ICON_RING_RADIUS = 236;

export const APP_ICON_RING_WIDTH = 16;

export const APP_ICON_SEAM_WIDTH = 15;

export interface IconGradient {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  stops: readonly (readonly [offset: number, color: string])[];
}

export const APP_ICON_RING_GRADIENT: IconGradient = {
  x1: 0,
  y1: 0,
  x2: 512,
  y2: 512,
  stops: [
    [0, "#67e8f9"],
    [0.5, "#3b82f6"],
    [1, "#4338ca"],
  ],
};

export interface IconBlade {
  key: string;
  path: string;
  gradient: IconGradient;
}

export const APP_ICON_BLADES: readonly IconBlade[] = [
  {
    key: "a",
    path: "M350 256 L209 337.41 Q150.54 371.16 74.11 329.02 A196 196 0 0 0 410.19 377.01 Q408.46 289.75 350 256 Z",
    gradient: {
      x1: 256,
      y1: 256,
      x2: 216,
      y2: 452,
      stops: [
        [0, "#60a5fa"],
        [1, "#2563eb"],
      ],
    },
  },
  {
    key: "b",
    path: "M209 337.41 L209 174.59 Q209 107.09 283.7 61.97 A196 196 0 0 0 74.11 329.02 Q150.54 371.16 209 337.41 Z",
    gradient: {
      x1: 256,
      y1: 256,
      x2: 60,
      y2: 216,
      stops: [
        [0, "#4f46e5"],
        [1, "#312e81"],
      ],
    },
  },
  {
    key: "c",
    path: "M209 174.59 L350 256 Q408.46 289.75 410.19 377.01 A196 196 0 0 0 283.7 61.97 Q209 107.09 209 174.59 Z",
    gradient: {
      x1: 256,
      y1: 256,
      x2: 316,
      y2: 60,
      stops: [
        [0, "#22d3ee"],
        [1, "#3b82f6"],
      ],
    },
  },
];

/* Thin gaps cut between the blades so they read as three pieces. */
export const APP_ICON_BLADE_SEAMS =
  "M209 337.41 Q150.54 371.16 74.11 329.02 M209 174.59 Q209 107.09 283.7 61.97 M350 256 Q408.46 289.75 410.19 377.01";

const gradientMarkup = (id: string, gradient: IconGradient): string =>
  `<linearGradient id="${id}" gradientUnits="userSpaceOnUse" x1="${gradient.x1}" y1="${gradient.y1}" x2="${gradient.x2}" y2="${gradient.y2}">${gradient.stops
    .map(
      ([offset, color]) => `<stop offset="${offset}" stop-color="${color}"/>`,
    )
    .join("")}</linearGradient>`;

/* The loading icon as plain SVG markup, for the splash written into the page HTML. The element with
 * the given class turns; the page's own CSS makes it spin. */
export const appIconLoaderSvg = (size: number, bladesClass: string): string =>
  [
    `<svg viewBox="${APP_ICON_VIEW_BOX}" width="${size}" height="${size}" aria-hidden="true">`,
    `<defs>`,
    gradientMarkup("splash-ring", APP_ICON_RING_GRADIENT),
    ...APP_ICON_BLADES.map((blade) =>
      gradientMarkup(`splash-blade-${blade.key}`, blade.gradient),
    ),
    `<mask id="splash-seams" maskUnits="userSpaceOnUse" x="0" y="0" width="512" height="512"><rect width="512" height="512" fill="#fff"/><path d="${APP_ICON_BLADE_SEAMS}" fill="none" stroke="#000" stroke-width="${APP_ICON_SEAM_WIDTH}" stroke-linecap="round"/></mask>`,
    `</defs>`,
    `<circle cx="256" cy="256" r="${APP_ICON_RING_RADIUS}" fill="none" stroke="url(#splash-ring)" stroke-width="${APP_ICON_RING_WIDTH}"/>`,
    `<g class="${bladesClass}" mask="url(#splash-seams)">`,
    ...APP_ICON_BLADES.map(
      (blade) =>
        `<path d="${blade.path}" fill="url(#splash-blade-${blade.key})"/>`,
    ),
    `</g>`,
    `</svg>`,
  ].join("");
