import { describe, expect, it } from "vitest";
import { fitText, type FitLine } from "./textFit";

const line = (count: number, endsClauseAt: number[] = []): FitLine => ({
  words: Array.from({ length: count }, (_, index) => ({
    width: 10,
    gap: 2,
    endsClause: endsClauseAt.includes(index),
    start: index * 11,
    end: index * 11 + 10,
  })),
  rowHeight: 10,
  indent: 0,
});

const options = {
  box: { width: 120, height: 60 },
  minScale: 1,
  maxScale: 4,
  zoom: 1,
  breakdown: true,
};

const wordsIn = (body: FitLine[], parts: ReturnType<typeof fitText>["parts"]) =>
  parts.map(({ from, to }) =>
    body.reduce((count, { words }, index) => {
      if (index < from.line || index > to.line) return count;
      const first = index === from.line ? from.word : 0;
      const end = index === to.line ? to.word : words.length;
      return count + Math.max(0, end - first);
    }, 0),
  );

describe("fitting text to a box", () => {
  it("grows a few words until they fill the box", () => {
    const fit = fitText({ ...options, body: [line(4)] });

    expect(fit.scale).toBeGreaterThan(2);
    expect(fit.parts).toHaveLength(1);
    expect(fit.overflows).toBe(false);
  });

  it("never grows past the largest size allowed", () => {
    const fit = fitText({ ...options, body: [line(1)], maxScale: 1.5 });

    expect(fit.scale).toBe(1.5);
  });

  it("breaks text that doesn't fit at a readable size, keeping every word", () => {
    const body = [line(150)];
    const fit = fitText({ ...options, body });
    const counts = wordsIn(body, fit.parts);

    expect(fit.scale).toBeGreaterThanOrEqual(1);
    expect(fit.parts.length).toBe(3);
    expect(counts.reduce((sum, count) => sum + count, 0)).toBe(150);
    expect(Math.min(...counts)).toBeGreaterThan(30);
  });

  it("grows the parts until they fill the box, without adding another", () => {
    const body = [line(70)];
    const fit = fitText({ ...options, body });

    expect(fit.parts).toHaveLength(2);
    expect(fit.scale).toBeGreaterThan(1.1);
  });

  it("keeps the footer's size while the words are zoomed in", () => {
    const body = [line(30)];
    const footer = [line(2)];
    const resting = fitText({ ...options, body, footer });
    const zoomed = fitText({ ...options, body, footer, zoom: 2 });

    expect(zoomed.scale).toBeGreaterThan(resting.scale);
    expect(zoomed.footerScale).toBeCloseTo(resting.footerScale);
  });

  it("makes more parts as the text is zoomed in", () => {
    const body = [line(60)];
    const resting = fitText({ ...options, body });
    const zoomed = fitText({ ...options, body, zoom: 2 });

    expect(resting.parts).toHaveLength(1);
    expect(zoomed.scale).toBeCloseTo(resting.scale * 2);
    expect(zoomed.parts.length).toBeGreaterThan(2);
  });

  it("ends a part at a line break rather than in the middle of a line", () => {
    const body = [line(30), line(30), line(30), line(30)];
    const fit = fitText({ ...options, body });

    expect(fit.parts.every(({ to }) => to.word === 0)).toBe(true);
  });

  it("cuts a long line at the end of a clause when one is near", () => {
    const body = [line(80, [33])];
    const fit = fitText({ ...options, body });

    expect(fit.parts[0].to).toEqual({ line: 0, word: 34 });
  });

  it("leaves room for the footer under every part", () => {
    const body = [line(100)];
    const alone = fitText({ ...options, body });
    const footed = fitText({ ...options, body, footer: [line(2), line(2)] });

    expect(footed.parts.length).toBeGreaterThan(alone.parts.length);
  });

  it("keeps everything in one part and says it overflows when breaking down is off", () => {
    const body = [line(60)];
    const resting = fitText({ ...options, body, breakdown: false });
    const zoomed = fitText({ ...options, body, zoom: 2, breakdown: false });

    expect(resting.overflows).toBe(false);
    expect(zoomed.parts).toHaveLength(1);
    expect(zoomed.overflows).toBe(true);
  });

  it("shrinks past the smallest size only as far as the longest word needs", () => {
    const long: FitLine = {
      words: [{ width: 240, gap: 0, endsClause: false, start: 0, end: 20 }],
      rowHeight: 10,
      indent: 0,
    };

    expect(fitText({ ...options, body: [long] }).scale).toBeCloseTo(0.5);
  });

  it("copes with blank text and a box with no room", () => {
    expect(fitText({ ...options, body: [line(0)] }).parts).toHaveLength(1);
    expect(
      fitText({ ...options, body: [line(3)], box: { width: 0, height: 0 } })
        .parts,
    ).toHaveLength(1);
  });
});
