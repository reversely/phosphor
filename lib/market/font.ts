import type { Pt } from "./gerber";

/**
 * A single-stroke capital font for silkscreen. Glyphs sit on a grid 6 units tall (0 = cap line,
 * 6 = baseline). Strokes are separated by "|"; a stroke with one point is a dot.
 */
const GLYPHS: Record<string, { w: number; d: string }> = {
  A: { w: 4, d: "0,6 0,2 2,0 4,2 4,6|0,3.6 4,3.6" },
  B: { w: 4, d: "0,6 0,0 3,0 4,1 4,2 3,3 0,3|3,3 4,4 4,5 3,6 0,6" },
  C: { w: 4, d: "4,1 3,0 1,0 0,1 0,5 1,6 3,6 4,5" },
  D: { w: 4, d: "0,0 0,6 2.5,6 4,4.5 4,1.5 2.5,0 0,0" },
  E: { w: 4, d: "4,0 0,0 0,6 4,6|0,3 3,3" },
  F: { w: 4, d: "4,0 0,0 0,6|0,3 3,3" },
  G: { w: 4, d: "4,1 3,0 1,0 0,1 0,5 1,6 3,6 4,5 4,3.4 2.4,3.4" },
  H: { w: 4, d: "0,0 0,6|4,0 4,6|0,3 4,3" },
  I: { w: 2, d: "0,0 2,0|1,0 1,6|0,6 2,6" },
  J: { w: 4, d: "4,0 4,5 3,6 1,6 0,5" },
  K: { w: 4, d: "0,0 0,6|4,0 0,3.6|1.2,2.7 4,6" },
  L: { w: 4, d: "0,0 0,6 4,6" },
  M: { w: 5, d: "0,6 0,0 2.5,3.4 5,0 5,6" },
  N: { w: 4, d: "0,6 0,0 4,6 4,0" },
  O: { w: 4, d: "1,0 3,0 4,1 4,5 3,6 1,6 0,5 0,1 1,0" },
  P: { w: 4, d: "0,6 0,0 3,0 4,1 4,2 3,3 0,3" },
  Q: { w: 4, d: "1,0 3,0 4,1 4,5 3,6 1,6 0,5 0,1 1,0|2.6,4.6 4,6" },
  R: { w: 4, d: "0,6 0,0 3,0 4,1 4,2 3,3 0,3|2,3 4,6" },
  S: { w: 4, d: "4,1 3,0 1,0 0,1 0,2 1,3 3,3 4,4 4,5 3,6 1,6 0,5" },
  T: { w: 4, d: "0,0 4,0|2,0 2,6" },
  U: { w: 4, d: "0,0 0,5 1,6 3,6 4,5 4,0" },
  V: { w: 4, d: "0,0 2,6 4,0" },
  W: { w: 5, d: "0,0 1.2,6 2.5,2.6 3.8,6 5,0" },
  X: { w: 4, d: "0,0 4,6|4,0 0,6" },
  Y: { w: 4, d: "0,0 2,3 4,0|2,3 2,6" },
  Z: { w: 4, d: "0,0 4,0 0,6 4,6" },
  "0": { w: 4, d: "1,0 3,0 4,1 4,5 3,6 1,6 0,5 0,1 1,0" },
  "1": { w: 3, d: "0,1 1.5,0 1.5,6|0,6 3,6" },
  "2": { w: 4, d: "0,1 1,0 3,0 4,1 4,2 0,6 4,6" },
  "3": { w: 4, d: "0,1 1,0 3,0 4,1 4,2 3,3 1.5,3|3,3 4,4 4,5 3,6 1,6 0,5" },
  "4": { w: 4, d: "3,6 3,0 0,4 4,4" },
  "5": { w: 4, d: "4,0 0,0 0,3 3,3 4,4 4,5 3,6 1,6 0,5" },
  "6": { w: 4, d: "3.5,0 1,0 0,1 0,5 1,6 3,6 4,5 4,4 3,3 0,3" },
  "7": { w: 4, d: "0,0 4,0 1.5,6" },
  "8": { w: 4, d: "1,3 0,2 0,1 1,0 3,0 4,1 4,2 3,3 1,3 0,4 0,5 1,6 3,6 4,5 4,4 3,3" },
  "9": { w: 4, d: "0.5,6 3,6 4,5 4,1 3,0 1,0 0,1 0,2 1,3 4,3" },
  ".": { w: 1, d: "0.5,6" },
  ",": { w: 1, d: "0.8,5.6 0.3,7" },
  ":": { w: 1, d: "0.5,2|0.5,5.4" },
  "·": { w: 1, d: "0.5,3" },
  "-": { w: 3, d: "0,3 3,3" },
  "/": { w: 3, d: "0,6 3,0" },
  "'": { w: 1, d: "0.5,0 0.5,1.6" },
  "×": { w: 3, d: "0,1.6 3,4.6|3,1.6 0,4.6" },
  "°": { w: 1.6, d: "0.8,0 1.6,0.8 0.8,1.6 0,0.8 0.8,0" },
  "&": { w: 4, d: "4,6 0.8,2 0.8,1 1.6,0 2.6,0 3.2,1 3.2,1.8 0,4.2 0,5.2 1,6 2.4,6 4,3.6" },
};

const GAP = 1.6;
const SPACE = 3;

function parse(d: string): Pt[][] {
  return d.split("|").map((s) =>
    s
      .trim()
      .split(/\s+/)
      .map((pair) => pair.split(",").map(Number) as Pt),
  );
}

const PARSED = Object.fromEntries(Object.entries(GLYPHS).map(([k, g]) => [k, { w: g.w, strokes: parse(g.d) }]));

export function textWidth(value: string, capHeight: number, tracking = 0) {
  const u = capHeight / 6;
  let w = 0;
  const chars = [...value.toUpperCase()];
  chars.forEach((ch, i) => {
    const g = PARSED[ch];
    w += (g ? g.w : SPACE) * u;
    if (i < chars.length - 1) w += GAP * u + tracking;
  });
  return w;
}

/** Strokes for a line of text, with `at` at the left end of the baseline. */
export function strokeText(value: string, at: Pt, capHeight: number, tracking = 0): Pt[][] {
  const u = capHeight / 6;
  const out: Pt[][] = [];
  let x = at[0];
  for (const ch of value.toUpperCase()) {
    const g = PARSED[ch];
    if (g) {
      for (const s of g.strokes) out.push(s.map(([gx, gy]) => [x + gx * u, at[1] - (6 - gy) * u] as Pt));
      x += g.w * u;
    } else {
      x += SPACE * u;
    }
    x += GAP * u + tracking;
  }
  return out;
}
