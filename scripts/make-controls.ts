/**
 * Control boards for scripts/check-fab.py, so a passing check means something.
 *   control-bad   must fail on each planted defect:
 *                 a 0.10 mm line, a 0.10 mm gap between separate copper, a 0.2 mm drill, a hole off the board,
 *                 copper 0.25 mm from the edge, copper through an unplated hole, a plated hole with no ring,
 *                 silkscreen over a hole
 *   control-good  must pass: 0.3 mm lines with 0.5 mm gaps, lines crossing at sharp angles,
 *                 a plated hole with a ring, an unplated hole with bare board around it
 *
 *   npx tsx scripts/make-controls.ts OUT_DIR
 */
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { excellon, GerberLayer, type Hole, roundedRect } from "../lib/market/gerber";

function board(out: string, name: string, draw: (cu: GerberLayer, silk: GerberLayer) => void, holes: Hole[]) {
  const W = 40;
  const H = 30;
  const cu = new GerberLayer("Top copper", H);
  const silk = new GerberLayer("Top silkscreen", H);
  draw(cu, silk);
  const edge = new GerberLayer("Outline", H);
  const o = roundedRect(W, H, 2);
  edge.line([...o, o[0]], 0.2);
  const dir = join(out, name);
  mkdirSync(dir, { recursive: true });
  writeFileSync(join(dir, `${name}.GTL`), cu.toString());
  writeFileSync(join(dir, `${name}.GTO`), silk.toString());
  writeFileSync(join(dir, `${name}.GKO`), edge.toString());
  writeFileSync(join(dir, `${name}.DRL`), excellon(holes, H, true));
  if (holes.some((h) => !h.plated)) writeFileSync(join(dir, `${name}-NPTH.DRL`), excellon(holes, H, false));
}

const out = process.argv[2];
if (!out) throw new Error("usage: make-controls.ts OUT_DIR");

board(
  out,
  "control-bad",
  (cu, silk) => {
    cu.line([[5, 5], [35, 5]], 0.1); // too thin
    cu.line([[5, 10], [35, 10]], 0.3);
    cu.line([[5, 10.4], [35, 10.4]], 0.3); // 0.1 mm gap to the line above
    cu.line([[10, 29.6], [30, 29.6]], 0.3); // 0.25 mm from the bottom edge
    cu.line([[24, 15], [36, 15]], 0.3); // runs through the unplated hole at (30, 15)
    silk.dot([12, 20], 0.6); // on the plated hole at (12, 20)
  },
  [
    { at: [20, 25], diameter: 0.2, plated: true }, // drill too small, and no ring
    { at: [45, 15], diameter: 0.8, plated: true }, // off the board
    { at: [30, 15], diameter: 1.0, plated: false },
    { at: [12, 20], diameter: 0.8, plated: true },
  ],
);

board(
  out,
  "control-good",
  (cu, silk) => {
    for (let i = 0; i < 6; i++) cu.line([[5, 5 + i * 0.8], [35, 5 + i * 0.8]], 0.3); // 0.5 mm gaps
    cu.line([[5, 15], [35, 25]], 0.3);
    cu.line([[5, 25], [35, 15]], 0.3); // crosses the line above at a sharp angle
    cu.line([[20, 12], [8, 27]], 0.3);
    cu.dot([30, 12], 1.6); // ring for the plated hole
    silk.line([[3, 2], [12, 2]], 0.2);
  },
  [
    { at: [30, 12], diameter: 0.8, plated: true },
    { at: [34, 26], diameter: 1.0, plated: false },
  ],
);
console.log("controls written");
