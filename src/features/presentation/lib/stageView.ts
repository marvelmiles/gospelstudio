/* How far the words or picture are moved, as a share of the screen's width and height, so every screen moves them alike. */
export interface StagePan {
  x: number;
  y: number;
}

export interface StageView {
  zoom: number;
  pan: StagePan;
}

export const CENTRED: StagePan = { x: 0, y: 0 };

const PAN_LIMIT = 1;

const withinLimit = (value: number): number =>
  Math.max(-PAN_LIMIT, Math.min(PAN_LIMIT, value));

export const pannedBy = (pan: StagePan, dx: number, dy: number): StagePan => ({
  x: withinLimit(pan.x + dx),
  y: withinLimit(pan.y + dy),
});

export const isSameView = (a: StageView, b: StageView): boolean =>
  a.zoom === b.zoom && a.pan.x === b.pan.x && a.pan.y === b.pan.y;
