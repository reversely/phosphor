import { strokeText, textWidth } from "./font";
import { circle, excellon, GerberLayer, type Hole, type Pt, roundedRect, simplify } from "./gerber";

export type Side = "top" | "bottom";

/**
 * The inks a piece is drawn with. Each one is a combination of real fabrication layers:
 * gold    copper with the solder mask opened, so the surface finish shows
 * copper  copper left under the mask, which reads as a raised, tinted line
 * bare    mask opened over no copper, so the substrate shows
 * silk    silkscreen ink
 */
export type Ink = "gold" | "copper" | "bare" | "silk";

/** Mask openings over gold sit this much inside the copper, so edges stay crisp with no substrate halo. */
const MASK_INSET = 0.05;

export const LIMITS = {
  /** PCBWay standard service is 4/4 mil trace and space and 0.15 mm drill. Art stays well above these. */
  minLine: 0.2,
  minSilkLine: 0.2,
  minDrill: 0.3,
  /** Space kept between art and anything it must not touch: holes, labels, the board edge. */
  clearance: 0.3,
  edgeMargin: 1.2,
};

interface SideLayers {
  cu: GerberLayer;
  mask: GerberLayer;
  silk: GerberLayer;
}

/** A region art must stay out of. Coordinates are as seen from the top, like the files. */
type Keepout =
  | { side: Side | "both"; hard: boolean; kind: "circle"; at: Pt; r: number }
  | { side: Side | "both"; hard: boolean; kind: "rect"; x0: number; y0: number; x1: number; y1: number };

interface PlannedHole {
  at: Pt;
  drill: number;
  ring: number;
  plated: boolean;
  keepout: number;
}

export interface DrawOptions {
  /** Ignore soft keepouts (label areas). Holes and the board edge still apply. */
  free?: boolean;
  /** Distance from the board edge the art must keep, in mm. Defaults to the edge margin. */
  margin?: number;
}

function densify(points: Pt[], step: number): Pt[] {
  const out: Pt[] = [points[0]];
  for (let i = 1; i < points.length; i++) {
    const [ax, ay] = points[i - 1];
    const [bx, by] = points[i];
    const n = Math.max(1, Math.ceil(Math.hypot(bx - ax, by - ay) / step));
    for (let k = 1; k <= n; k++) out.push([ax + ((bx - ax) * k) / n, ay + ((by - ay) * k) / n]);
  }
  return out;
}

export class Board {
  readonly top: SideLayers;
  readonly bottom: SideLayers;
  readonly outlineLayer: GerberLayer;
  readonly holes: Hole[] = [];
  readonly outline: Pt[];
  private readonly planned: PlannedHole[] = [];
  private readonly keepouts: Keepout[] = [];
  private finished = false;

  constructor(
    readonly widthMm: number,
    readonly heightMm: number,
    readonly shape: { kind: "rect"; radius: number } | { kind: "round" },
  ) {
    const make = (name: string) => new GerberLayer(name, heightMm);
    this.top = { cu: make("Top copper"), mask: make("Top solder mask"), silk: make("Top silkscreen") };
    this.bottom = { cu: make("Bottom copper"), mask: make("Bottom solder mask"), silk: make("Bottom silkscreen") };
    this.outlineLayer = make("Board outline");
    this.outline =
      shape.kind === "round"
        ? circle([widthMm / 2, heightMm / 2], widthMm / 2, 360)
        : roundedRect(widthMm, heightMm, shape.radius);
    this.outlineLayer.line([...this.outline, this.outline[0]], 0.2);
  }

  /** Bottom-side art is given as seen from the bottom. Files describe it as seen from the top. */
  map(side: Side, p: Pt): Pt {
    return side === "top" ? p : [this.widthMm - p[0], p[1]];
  }

  private mapAll(side: Side, pts: Pt[]) {
    return pts.map((p) => this.map(side, p));
  }

  /** True when a point is on the board with at least `margin` mm to the edge. */
  inside(p: Pt, margin = LIMITS.edgeMargin) {
    const [x, y] = p;
    if (this.shape.kind === "round") {
      const r = this.widthMm / 2 - margin;
      return Math.hypot(x - this.widthMm / 2, y - this.heightMm / 2) <= r;
    }
    if (!(x >= margin && y >= margin && x <= this.widthMm - margin && y <= this.heightMm - margin)) return false;
    const rr = this.shape.radius;
    const cx = Math.min(Math.max(x, rr), this.widthMm - rr);
    const cy = Math.min(Math.max(y, rr), this.heightMm - rr);
    return Math.hypot(x - cx, y - cy) <= rr - margin || (x >= rr && x <= this.widthMm - rr) || (y >= rr && y <= this.heightMm - rr);
  }

  /** Split a path into the runs that stay inside `keep`. */
  clip(points: Pt[], keep: (p: Pt) => boolean = (p) => this.inside(p)): Pt[][] {
    const runs: Pt[][] = [];
    let run: Pt[] = [];
    for (const p of points) {
      if (keep(p)) run.push(p);
      else if (run.length) {
        if (run.length > 1) runs.push(run);
        run = [];
      }
    }
    if (run.length > 1) runs.push(run);
    return runs;
  }

  /** Keep art on `side` out of a rectangle given in that side's view. Text and frames can still go there. */
  keepClear(side: Side, x0: number, y0: number, x1: number, y1: number) {
    const a = this.map(side, [x0, y0]);
    const b = this.map(side, [x1, y1]);
    this.keepouts.push({ side, hard: false, kind: "rect", x0: Math.min(a[0], b[0]), y0, x1: Math.max(a[0], b[0]), y1 });
    return this;
  }

  /** Keep art on `side` out of a circle given in that side's view. */
  keepClearCircle(side: Side, at: Pt, r: number) {
    this.keepouts.push({ side, hard: false, kind: "circle", at: this.map(side, at), r });
    return this;
  }

  /** True when a top-view point clears every keepout that applies by at least `pad`. */
  private clear(side: Side, q: Pt, pad: number, free: boolean) {
    for (const k of this.keepouts) {
      if (k.side !== "both" && k.side !== side) continue;
      if (free && !k.hard) continue;
      if (k.kind === "circle") {
        if (Math.hypot(q[0] - k.at[0], q[1] - k.at[1]) < k.r + pad) return false;
      } else if (q[0] > k.x0 - pad && q[0] < k.x1 + pad && q[1] > k.y0 - pad && q[1] < k.y1 + pad) {
        return false;
      }
    }
    return true;
  }

  /** True when a point given in `side`'s view is somewhere art of half-width `halfWidth` may go. */
  allowed(side: Side, p: Pt, halfWidth = 0, opts: DrawOptions = {}) {
    const q = this.map(side, p);
    return this.inside(q, (opts.margin ?? LIMITS.edgeMargin) + halfWidth) && this.clear(side, q, halfWidth + LIMITS.clearance, !!opts.free);
  }

  stroke(side: Side, ink: Ink, points: Pt[], width: number, opts: DrawOptions = {}) {
    if (points.length < 2) return this;
    const s = this[side];
    const w = ink === "silk" ? Math.max(width, LIMITS.minSilkLine) : Math.max(width, LIMITS.minLine);
    const runs = this.clip(densify(points, 0.2), (p) => this.allowed(side, p, w / 2, opts));
    for (const run of runs) {
      const pts = simplify(this.mapAll(side, run), 0.01);
      if (ink === "silk") s.silk.line(pts, w);
      if (ink === "gold" || ink === "copper") s.cu.line(pts, w);
      if (ink === "gold") s.mask.line(pts, Math.max(w - 2 * MASK_INSET, 0.1));
      if (ink === "bare") s.mask.line(pts, w);
    }
    return this;
  }

  /** A filled polygon. Regions are not clipped, so callers keep them inside the board and off holes. */
  fill(side: Side, ink: Ink, polygon: Pt[]) {
    const s = this[side];
    const pts = this.mapAll(side, polygon);
    if (ink === "silk") s.silk.region(pts);
    if (ink === "gold" || ink === "copper") s.cu.region(pts);
    if (ink === "gold" || ink === "bare") s.mask.region(pts);
    return this;
  }

  dot(side: Side, ink: Ink, center: Pt, diameter: number, opts: DrawOptions = {}) {
    const d = ink === "silk" ? Math.max(diameter, LIMITS.minSilkLine) : Math.max(diameter, LIMITS.minLine);
    if (!this.allowed(side, center, d / 2, opts)) return this;
    const s = this[side];
    const c = this.map(side, center);
    if (ink === "silk") s.silk.dot(c, d);
    if (ink === "gold" || ink === "copper") s.cu.dot(c, d);
    if (ink === "gold") s.mask.dot(c, Math.max(d - 2 * MASK_INSET, 0.1));
    if (ink === "bare") s.mask.dot(c, d);
    return this;
  }

  /** Remove anything already drawn on one side inside a polygon (given in that side's view). */
  erase(side: Side, polygon: Pt[]) {
    const s = this[side];
    const pts = this.mapAll(side, polygon);
    for (const layer of [s.cu, s.mask, s.silk]) layer.polarity(false).region(pts).polarity(true);
    return this;
  }

  /**
   * A plated hole with a gold ring on both sides. Call before drawing art: the art routes around it.
   * Coordinates are top view.
   */
  hole(center: Pt, drill: number, ring: number, keepout = 0.4) {
    const d = Math.max(drill, LIMITS.minDrill);
    this.planned.push({ at: center, drill: d, ring, plated: true, keepout });
    this.keepouts.push({ side: "both", hard: true, kind: "circle", at: center, r: ring / 2 + keepout });
    return this;
  }

  /** An unplated hole for hanging or mounting, with bare substrate around it. Top view. */
  mountingHole(center: Pt, drill: number, keepout = 1.2) {
    this.planned.push({ at: center, drill, ring: 0, plated: false, keepout });
    this.keepouts.push({ side: "both", hard: true, kind: "circle", at: center, r: drill / 2 + keepout });
    return this;
  }

  /** Planned holes in `side`'s view, for placing things around them. */
  holesSeenFrom(side: Side) {
    return this.planned.map((h) => ({ at: this.map(side, h.at), r: (h.ring || h.drill) / 2 + h.keepout }));
  }

  text(
    side: Side,
    ink: Ink,
    value: string,
    at: Pt,
    capHeight: number,
    opts: { align?: "left" | "center" | "right"; tracking?: number; weight?: number } = {},
  ) {
    const tracking = opts.tracking ?? 0;
    const w = textWidth(value, capHeight, tracking);
    const x0 = opts.align === "center" ? at[0] - w / 2 : opts.align === "right" ? at[0] - w : at[0];
    const weight = opts.weight ?? Math.max(capHeight * 0.11, LIMITS.minSilkLine);
    for (const stroke of strokeText(value, [x0, at[1]], capHeight, tracking)) {
      if (stroke.length === 1) this.dot(side, ink, stroke[0], weight, { free: true });
      else this.stroke(side, ink, stroke, weight, { free: true });
    }
    return w;
  }

  /**
   * Plate the planned holes and record the drill hits. Call once, after all art.
   *
   * Nothing is cut away here. Strokes and dots already route around holes and stay inside the edge
   * margin, and fills are checked by their callers. Cutting with clear polarity would add a nested
   * mask per cut in every SVG render, which made boards with many holes take seconds to draw.
   */
  finish() {
    if (this.finished) return this;
    this.finished = true;
    for (const h of this.planned) {
      if (h.plated) {
        for (const s of [this.top, this.bottom]) {
          s.cu.dot(h.at, h.ring);
          s.mask.dot(h.at, h.ring - 2 * MASK_INSET);
        }
      }
      this.holes.push({ at: h.at, diameter: h.drill, plated: h.plated });
    }
    return this;
  }

  /** The files a fab expects, named with the Protel extensions PCBWay lists. */
  files(base: string): Record<string, string> {
    this.finish();
    const out: Record<string, string> = {
      [`${base}.GTL`]: this.top.cu.toString(),
      [`${base}.GTS`]: this.top.mask.toString(),
      [`${base}.GTO`]: this.top.silk.toString(),
      [`${base}.GBL`]: this.bottom.cu.toString(),
      [`${base}.GBS`]: this.bottom.mask.toString(),
      [`${base}.GBO`]: this.bottom.silk.toString(),
      [`${base}.GKO`]: this.outlineLayer.toString(),
    };
    if (this.holes.some((h) => h.plated)) out[`${base}.DRL`] = excellon(this.holes, this.heightMm, true);
    if (this.holes.some((h) => !h.plated)) out[`${base}-NPTH.DRL`] = excellon(this.holes, this.heightMm, false);
    return out;
  }
}
