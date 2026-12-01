import { Board } from "./board";
import { contours } from "./contours";
import { circle, type Pt, roundedRect } from "./gerber";
import { fbm, rng } from "./noise";

/**
 * Every piece follows the same order: plan holes and label areas, draw the art (which routes
 * around them), sign the back, then finish (trim the edge band and plate the holes).
 */

export interface Signature {
  title: string;
  maker: string;
  edition: string;
  year: number;
}

const TAU = Math.PI * 2;

function arc(c: Pt, r: number, a0: number, a1: number, segLen = 0.35): Pt[] {
  const n = Math.max(6, Math.ceil((Math.abs(a1 - a0) * r) / segLen));
  return Array.from({ length: n + 1 }, (_, i) => {
    const a = a0 + ((a1 - a0) * i) / n;
    return [c[0] + Math.cos(a) * r, c[1] + Math.sin(a) * r] as Pt;
  });
}

/** A closed circle polyline whose chords stay within `chord` mm of the true curve. */
function ring(c: Pt, r: number, chord = 0.015): Pt[] {
  const seg = Math.max(24, Math.ceil(Math.PI / Math.acos(Math.max(-1, 1 - chord / r))));
  const pts = circle(c, r, seg);
  return [...pts, pts[0]];
}

function cornerHoles(b: Board, inset: number) {
  const W = b.widthMm;
  const H = b.heightMm;
  for (const p of [
    [inset, inset],
    [W - inset, inset],
    [inset, H - inset],
    [W - inset, H - inset],
  ] as Pt[])
    b.mountingHole(p, 3.2);
}

/**
 * The back of every piece: a fine copper hatch under the mask and a signature. The plate goes as
 * close to the centre as the holes allow; where holes leave no room for it, the signature drops to
 * two lines that fit between them.
 */
function signBack(b: Board, s: Signature) {
  const W = b.widthMm;
  const H = b.heightMm;
  const holes = b.holesSeenFrom("bottom");
  const fits = (cx: number, cy: number, pw: number, ph: number, pad: number) => {
    const x0 = cx - pw / 2 - pad;
    const x1 = cx + pw / 2 + pad;
    const y0 = cy - ph / 2 - pad;
    const y1 = cy + ph / 2 + pad;
    if (!([[x0, y0], [x1, y0], [x0, y1], [x1, y1]] as Pt[]).every((p) => b.inside(p, 2.5))) return false;
    return holes.every((h) => {
      const dx = Math.max(Math.abs(h.at[0] - cx) - (pw / 2 + pad), 0);
      const dy = Math.max(Math.abs(h.at[1] - cy) - (ph / 2 + pad), 0);
      return Math.hypot(dx, dy) > h.r + 0.3;
    });
  };
  const place = (pw: number, ph: number, pad: number) => {
    let best: { x: number; y: number; d: number } | null = null;
    for (let y = ph / 2; y <= H - ph / 2; y += 0.5)
      for (let x = pw / 2; x <= W - pw / 2; x += 0.5) {
        const d = Math.hypot(x - W / 2, y - H / 2);
        if ((!best || d < best.d) && fits(x, y, pw, ph, pad)) best = { x, y, d };
      }
    return best;
  };
  const pw = Math.min(W - 18, 66);
  const full = place(pw, 31, 1.5);
  const compact = full ? null : place(pw, 6, 0.6);
  const spot = full ?? compact;
  if (spot) {
    const pad = full ? 1.5 : 0.6;
    const ph = full ? 31 : 6;
    b.keepClear("bottom", spot.x - pw / 2 - pad, spot.y - ph / 2 - pad, spot.x + pw / 2 + pad, spot.y + ph / 2 + pad);
  }
  for (let k = -H; k < W; k += 2.4) b.stroke("bottom", "copper", [[k, 0], [k + H, H]], 0.25);
  if (full) {
    const { x: cx, y: cy } = full;
    const plate = roundedRect(pw, 31, 2.5).map(([x, y]) => [x + cx - pw / 2, y + cy - 15.5] as Pt);
    b.stroke("bottom", "gold", [...plate, plate[0]], 0.5, { free: true });
    b.text("bottom", "silk", s.title, [cx, cy - 6], 3.4, { align: "center", tracking: 0.7, weight: 0.3 });
    b.text("bottom", "silk", `BY ${s.maker}`, [cx, cy + 0.5], 1.8, { align: "center", tracking: 0.3 });
    b.text("bottom", "silk", `${s.edition} · ${s.year}`, [cx, cy + 5.2], 1.4, { align: "center", tracking: 0.3 });
    b.text("bottom", "silk", `${W} × ${H} MM · ENIG · 1.6 MM FR-4`, [cx, cy + 9], 1.2, { align: "center", tracking: 0.2 });
    b.text("bottom", "gold", "PHOSPHOR", [cx, cy + 13.2], 1.4, { align: "center", tracking: 1.2, weight: 0.24 });
  } else if (compact) {
    const { x: cx, y: cy } = compact;
    b.text("bottom", "silk", s.title, [cx, cy + 0.2], 2.4, { align: "center", tracking: 0.6, weight: 0.26 });
    b.text("bottom", "silk", `BY ${s.maker} · ${s.year} · PHOSPHOR`, [cx, cy + 2.6], 1.2, { align: "center", tracking: 0.2 });
  }
}

/* ------------------------------------------------------------------ pieces */

export function tidewater(seed: number, sig: Signature) {
  const D = 120;
  const R = D / 2;
  const c: Pt = [R, R];
  const b = new Board(D, D, { kind: "round" });
  b.mountingHole([R, 5.4], 3.2, 1);
  const labels = (["N", "E", "S", "W"] as const).map((label, i) => {
    const a = (i * Math.PI) / 2 - Math.PI / 2;
    const p: Pt = [R + Math.cos(a) * (R - 11), R + Math.sin(a) * (R - 11)];
    b.keepClearCircle("top", p, 2);
    return { label, p };
  });
  const n = fbm(seed, 4, 2, 0.45);
  const field = (x: number, y: number) => {
    const r = Math.hypot(x - R, y - R) / R;
    return n(x * 0.017, y * 0.017) + 0.5 * (1 - r * r);
  };
  // Levels at equal-area quantiles, so contours spread across the whole chart instead of bunching.
  const samples: number[] = [];
  for (let y = 0; y <= D; y += 1)
    for (let x = 0; x <= D; x += 1) if (Math.hypot(x - R, y - R) <= R - 9) samples.push(field(x, y));
  samples.sort((p, q) => p - q);
  const count = 26;
  const levels = Array.from({ length: count }, (_, i) => samples[Math.floor(((i + 0.5) / (count + 0.5)) * samples.length)]);
  const lines = contours(field, { x0: 0, y0: 0, x1: D, y1: D }, 0.35, levels);
  const keep = (p: Pt) => Math.hypot(p[0] - R, p[1] - R) <= R - 8.6;
  // On steep ground neighbouring contours crowd together. Drawing from the summit down, any stretch
  // that comes within 0.8 mm of a line already drawn is left out, so separate lines never nearly touch.
  const cell = 1;
  const taken = new Map<number, Pt[]>();
  const hkey = (x: number, y: number) => Math.floor(x / cell) * 4096 + Math.floor(y / cell);
  const crowded = (p: Pt) => {
    for (let i = -1; i <= 1; i++)
      for (let j = -1; j <= 1; j++)
        for (const q of taken.get(hkey(p[0] + i * cell, p[1] + j * cell)) ?? []) if (Math.hypot(p[0] - q[0], p[1] - q[1]) < 0.8) return true;
    return false;
  };
  const take = (pts: Pt[]) =>
    pts.forEach((p) => {
      const k = hkey(p[0], p[1]);
      const list = taken.get(k);
      if (list) list.push(p);
      else taken.set(k, [p]);
    });
  for (let li = lines.length - 1; li >= 0; li--) {
    const major = li % 5 === 4;
    const accepted: Pt[][] = [];
    for (const l of lines[li]) {
      // Split where crowded; at every break, pull both ends back 0.7 mm so a break is a clear gap.
      const ok = l.map((p) => !crowded(p));
      for (let i = 0; i < l.length; ) {
        if (!ok[i]) {
          i++;
          continue;
        }
        let j = i;
        while (j + 1 < l.length && ok[j + 1]) j++;
        const from = i > 0 ? i + 2 : i;
        const to = j < l.length - 1 ? j - 2 : j;
        if (to - from > 4) accepted.push(l.slice(from, to + 1));
        i = j + 1;
      }
    }
    for (const run of accepted) {
      take(run);
      b.stroke("top", major ? "gold" : "copper", run, major ? 0.5 : 0.3, { margin: 8.6 });
    }
  }
  for (const l of lines[lines.length - 1]) {
    const closed = Math.hypot(l[0][0] - l[l.length - 1][0], l[0][1] - l[l.length - 1][1]) < 1e-6;
    if (closed && l.every((p) => keep(p) && b.allowed("top", p, 0.3))) b.fill("top", "gold", l);
  }
  b.stroke("top", "gold", ring(c, R - 6.6), 0.45);
  for (let deg = 0; deg < 360; deg += 5) {
    const a = (deg * Math.PI) / 180 - Math.PI / 2;
    const long = deg % 30 === 0;
    const p = (r: number): Pt => [R + Math.cos(a) * r, R + Math.sin(a) * r];
    b.stroke("top", "silk", [p(R - 5.5), p(long ? R - 2.6 : R - 4)], long ? 0.28 : 0.2);
  }
  for (const { label, p } of labels) b.text("top", "silk", label, [p[0], p[1] + 1.1], 2.2, { align: "center", weight: 0.24 });
  signBack(b, sig);
  return b.finish();
}

export function goldenAngle(_seed: number, sig: Signature) {
  const S = 100;
  const b = new Board(S, S, { kind: "rect", radius: 6 });
  const c: Pt = [S / 2, S / 2];
  const N = 377;
  const golden = Math.PI * (3 - Math.sqrt(5));
  const k = 41 / Math.sqrt(N);
  const pts = Array.from({ length: N }, (_, i) => {
    const r = k * Math.sqrt(i + 0.5);
    const a = i * golden;
    return [c[0] + Math.cos(a) * r, c[1] + Math.sin(a) * r] as Pt;
  });
  for (let i = 0; i < 21; i++) b.hole(pts[i], 0.5, 1.3, 0.25);
  cornerHoles(b, 5);
  // Spiral segments start outside the seed head, so none are cut short beside a hole.
  for (const step of [21, 34]) for (let i = 21; i + step < N; i++) b.stroke("top", "copper", [pts[i], pts[i + step]], 0.3);
  pts.forEach((p, i) => {
    if (i >= 21) b.dot("top", "gold", p, 0.9 + 1.5 * (i / N));
  });
  b.text("top", "silk", "1 1 2 3 5 8 13 21 34 55 89 144 233 377", [S / 2, S - 3.6], 1.5, { align: "center", tracking: 0.25 });
  b.text("top", "silk", "GOLDEN ANGLE · 137.508°", [S / 2, 5.4], 1.5, { align: "center", tracking: 0.5 });
  signBack(b, sig);
  return b.finish();
}

export function interference(_seed: number, sig: Signature) {
  const W = 140;
  const H = 90;
  const b = new Board(W, H, { kind: "rect", radius: 4 });
  const A: Pt = [57, 47];
  const B: Pt = [83, 43];
  b.hole(A, 0.8, 1.8, 0.3);
  b.hole(B, 0.8, 1.8, 0.3);
  const label = { x0: 7, y0: H - 13.5, x1: 52, y1: H - 7 };
  b.keepClear("top", label.x0, label.y0, label.x1, label.y1);
  const pitch = 1.9;
  for (let r = pitch; r < 125; r += pitch) {
    b.stroke("top", "gold", ring(A, r), 0.6, { margin: 3.2 });
    b.stroke("top", "copper", ring(B, r), 0.85, { margin: 3.2 });
  }
  // Where the rings are cut, at the edge and around the label, a raised copper binding joins every
  // cut end, so neighbouring ends never sit a hair apart as separate pieces of copper.
  const binding = roundedRect(W, H, 4, 3.2);
  b.top.cu.line([...binding, binding[0]], 0.7);
  const o = 0.4;
  b.top.cu.line(
    [
      [label.x0 - o, label.y0 - o],
      [label.x1 + o, label.y0 - o],
      [label.x1 + o, label.y1 + o],
      [label.x0 - o, label.y1 + o],
      [label.x0 - o, label.y0 - o],
    ],
    0.7,
  );
  b.text("top", "silk", "INTERFERENCE", [9, H - 9], 2.4, { tracking: 0.9, weight: 0.26 });
  signBack(b, sig);
  return b.finish();
}

export function selene(seed: number, sig: Signature) {
  const W = 90;
  const H = 130;
  const b = new Board(W, H, { kind: "rect", radius: 5 });
  const rand = rng(seed);
  const C: Pt = [45, 50];
  const R = 29;
  const k = 0.42;
  const stars: Pt[] = [];
  for (let tries = 0; tries < 4000 && stars.length < 170; tries++) {
    const p: Pt = [5 + rand() * (W - 10), 5 + rand() * (H - 10)];
    if (Math.hypot(p[0] - C[0], p[1] - C[1]) < R + 3) continue;
    if (p[1] > 108) continue;
    if (stars.some((q) => Math.hypot(p[0] - q[0], p[1] - q[1]) < 2.2)) continue;
    stars.push(p);
  }
  const bright = stars.filter((_, i) => i % 19 === 0);
  cornerHoles(b, 5);
  for (const p of bright) if (b.allowed("top", p, 1)) b.hole(p, 0.4, 1, 0.3);
  b.fill("top", "copper", circle(C, R, 480));
  const Rl = R - 0.08;
  const lit: Pt[] = [];
  for (let d = -90; d <= 90; d += 0.75) {
    const a = (d * Math.PI) / 180;
    lit.push([C[0] + Math.cos(a) * Rl, C[1] + Math.sin(a) * Rl]);
  }
  for (let y = C[1] + Rl; y >= C[1] - Rl; y -= 0.3) {
    const dy = y - C[1];
    lit.push([C[0] - k * Math.sqrt(Math.max(0, Rl * Rl - dy * dy)), y]);
  }
  b.fill("top", "bare", lit);
  const inLit = (p: Pt) => {
    const dy = p[1] - C[1];
    return Math.hypot(p[0] - C[0], dy) < Rl && p[0] - C[0] > -k * Math.sqrt(Math.max(0, Rl * Rl - dy * dy));
  };
  // Maria: dark plains where the mask stays closed over the gold.
  const mare = fbm(seed + 7, 4, 2, 0.5);
  const blobs = contours((x, y) => mare(x * 0.07, y * 0.07), { x0: C[0] - R, y0: C[1] - R, x1: C[0] + R, y1: C[1] + R }, 0.3, [0.16])[0];
  const maria = blobs.filter((l) => {
    const closed = Math.hypot(l[0][0] - l[l.length - 1][0], l[0][1] - l[l.length - 1][1]) < 1e-6;
    return closed && l.every((p) => Math.hypot(p[0] - C[0], p[1] - C[1]) < R - 2.5);
  });
  const craters: [Pt, number][] = [];
  for (let tries = 0; tries < 900 && craters.length < 52; tries++) {
    const rc = 0.7 + 4.6 * Math.pow(rand(), 2.4);
    const a = rand() * TAU;
    const rr = Math.sqrt(rand()) * (R - rc - 1.5);
    const p: Pt = [C[0] + Math.cos(a) * rr, C[1] + Math.sin(a) * rr];
    if (craters.some(([q, rq]) => Math.hypot(p[0] - q[0], p[1] - q[1]) < rc + rq + 0.6)) continue;
    craters.push([p, rc]);
  }
  // Every cut is made in one clear-polarity pass per layer. Each polarity switch becomes a nested
  // mask in an SVG render, so switching per crater made the picture slow to draw.
  b.top.mask.polarity(false);
  for (const l of maria) b.top.mask.region(l);
  for (const [p, rc] of craters) {
    if (!inLit(p)) continue;
    b.top.mask.line(ring(p, rc), 0.3);
    if (rc > 1.2) b.top.mask.line(arc(p, rc - 0.4, -1.25, 1.25), Math.min(0.9, rc * 0.28));
  }
  b.top.mask.polarity(true);
  b.top.cu.polarity(false);
  for (const [p, rc] of craters) if (!inLit(p)) b.top.cu.line(ring(p, rc), 0.3);
  b.top.cu.polarity(true);
  stars.forEach((p, i) => {
    if (i % 19 !== 0) b.dot("top", "silk", p, 0.2 + 0.45 * Math.pow(rand(), 3));
  });
  b.text("top", "silk", "SELENE", [W / 2, 118], 3.4, { align: "center", tracking: 2.6, weight: 0.3 });
  b.text("top", "silk", "WAXING GIBBOUS", [W / 2, 122.8], 1.4, { align: "center", tracking: 1 });
  signBack(b, sig);
  return b.finish();
}

export function meander(seed: number, sig: Signature) {
  const S = 110;
  const b = new Board(S, S, { kind: "rect", radius: 6 });
  const rand = rng(seed);
  const n = 9;
  const s = 11;
  const off = (S - n * s) / 2;
  for (let j = 1; j < n; j++) for (let i = 1; i < n; i++) b.hole([off + i * s, off + j * s], 0.6, 1.5, 0.4);
  cornerHoles(b, off);
  const arcs: Pt[][] = [];
  for (let j = 0; j < n; j++)
    for (let i = 0; i < n; i++) {
      const x0 = off + i * s;
      const y0 = off + j * s;
      if (rand() < 0.5) {
        arcs.push(arc([x0, y0], s / 2, 0, Math.PI / 2), arc([x0 + s, y0 + s], s / 2, Math.PI, 1.5 * Math.PI));
      } else {
        arcs.push(arc([x0 + s, y0], s / 2, Math.PI / 2, Math.PI), arc([x0, y0 + s], s / 2, -Math.PI / 2, 0));
      }
      b.dot("top", "bare", [x0 + s / 2, y0 + s / 2], 0.8);
    }
  for (const a of arcs) b.stroke("top", "copper", a, 3);
  for (const a of arcs) b.stroke("top", "gold", a, 1);
  signBack(b, sig);
  return b.finish();
}

export function undertow(seed: number, sig: Signature) {
  const W = 150;
  const H = 100;
  const b = new Board(W, H, { kind: "rect", radius: 4 });
  const rand = rng(seed);
  cornerHoles(b, 4.5);
  b.keepClear("top", W - 56, H - 15.5, W - 6.5, H - 6.5);
  const field = fbm(seed, 3, 2, 0.5);
  // An angle field: the current mostly runs east, bending and folding where the noise is strong.
  const vel = (p: Pt): Pt => {
    const a = -0.25 + 4.2 * field(p[0] * 0.011, p[1] * 0.011);
    return [Math.cos(a), Math.sin(a)];
  };
  const dsep = 1.9;
  const dtest = 1;
  const step = 0.35;
  const cell = dsep;
  const grid = new Map<number, [number, number, number, number][]>();
  const key = (x: number, y: number) => Math.floor(x / cell) * 1000 + Math.floor(y / cell);
  const near = (p: Pt, d: number, line: number, idx: number) => {
    const cx = Math.floor(p[0] / cell);
    const cy = Math.floor(p[1] / cell);
    for (let i = -1; i <= 1; i++)
      for (let j = -1; j <= 1; j++) {
        for (const [x, y, l, k] of grid.get((cx + i) * 1000 + cy + j) ?? []) {
          if (l === line && Math.abs(k - idx) < 14) continue;
          if (Math.hypot(x - p[0], y - p[1]) < d) return true;
        }
      }
    return false;
  };
  const add = (pts: Pt[], line: number) =>
    pts.forEach((p, idx) => {
      const k = key(p[0], p[1]);
      const list = grid.get(k);
      const item: [number, number, number, number] = [p[0], p[1], line, idx];
      if (list) list.push(item);
      else grid.set(k, [item]);
    });
  // Lines stop well short of the edge, the corner holes and the cartouche, so every end is a real end.
  const open = (p: Pt) => b.inside(p, 3.6) && b.allowed("top", p, 0.9);
  const seeds: Pt[] = [];
  for (let y = 4; y < H - 4; y += 1.6) for (let x = 4; x < W - 4; x += 1.6) seeds.push([x, y]);
  for (let i = seeds.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [seeds[i], seeds[j]] = [seeds[j], seeds[i]];
  }
  const lines: Pt[][] = [];
  for (const s0 of seeds) {
    if (!open(s0) || near(s0, dsep, -1, 0)) continue;
    const id = lines.length;
    const trace = (dir: number) => {
      const out: Pt[] = [];
      let p = s0;
      for (let i = 0; i < 420; i++) {
        const v1 = vel(p);
        const mid: Pt = [p[0] + (v1[0] * step * dir) / 2, p[1] + (v1[1] * step * dir) / 2];
        const v2 = vel(mid);
        const q: Pt = [p[0] + v2[0] * step * dir, p[1] + v2[1] * step * dir];
        if (!open(q) || near(q, dtest, id, dir * (i + 1))) break;
        if (out.some((o, k) => k < out.length - 20 && Math.hypot(o[0] - q[0], o[1] - q[1]) < dsep)) break;
        out.push(q);
        p = q;
      }
      return out;
    };
    const fwd = trace(1);
    const back = trace(-1);
    const pts = [...back.reverse(), s0, ...fwd];
    if (pts.length * step < 14) continue;
    add(pts, id);
    lines.push(pts);
  }
  const vias: Pt[] = [];
  const pads: Pt[] = [];
  lines.forEach((l, i) => {
    const gold = i % 7 === 3;
    b.stroke("top", gold ? "gold" : "copper", l, gold ? 0.5 : 0.35);
    for (const end of [l[0], l[l.length - 1]]) {
      // Lines that run off the art just stop; lines that end inside it land on a pad or a via,
      // unless another pad is so close the two would nearly touch.
      if (!b.inside(end, 5)) continue;
      if (pads.some((q) => Math.hypot(q[0] - end[0], q[1] - end[1]) < 1.45)) continue;
      pads.push(end);
      if (rand() < 0.3) vias.push(end);
      else b.dot("top", "gold", end, 1.1);
    }
  });
  // Vias are planned after the art on purpose: their rings sit on the line ends they finish.
  for (const v of vias) b.hole(v, 0.35, 0.9, 0);
  const box: Pt[] = [
    [W - 56, H - 15.5],
    [W - 6.5, H - 15.5],
    [W - 6.5, H - 6.5],
    [W - 56, H - 6.5],
  ];
  b.stroke("top", "silk", [...box, box[0]], 0.2, { free: true });
  b.text("top", "silk", "UNDERTOW", [W - 31.25, H - 11.2], 2.6, { align: "center", tracking: 1.4, weight: 0.28 });
  b.text("top", "silk", "FLOW FIELD · 1.9 MM SEPARATION", [W - 31.25, H - 8], 1.1, { align: "center", tracking: 0.2 });
  signBack(b, sig);
  return b.finish();
}

/** Hankin's polygons-in-contact construction for one tile. */
function hankin(poly: Pt[], theta: number): Pt[][] {
  const n = poly.length;
  const cx = poly.reduce((s, p) => s + p[0], 0) / n;
  const cy = poly.reduce((s, p) => s + p[1], 0) / n;
  const rays = poly.map((v, i) => {
    const w = poly[(i + 1) % n];
    const m: Pt = [(v[0] + w[0]) / 2, (v[1] + w[1]) / 2];
    const len = Math.hypot(w[0] - v[0], w[1] - v[1]);
    const d: Pt = [(w[0] - v[0]) / len, (w[1] - v[1]) / len];
    let nrm: Pt = [-d[1], d[0]];
    if (nrm[0] * (cx - m[0]) + nrm[1] * (cy - m[1]) < 0) nrm = [d[1], -d[0]];
    const plus: Pt = [Math.cos(theta) * d[0] + Math.sin(theta) * nrm[0], Math.cos(theta) * d[1] + Math.sin(theta) * nrm[1]];
    const minus: Pt = [-Math.cos(theta) * d[0] + Math.sin(theta) * nrm[0], -Math.cos(theta) * d[1] + Math.sin(theta) * nrm[1]];
    return { m, plus, minus };
  });
  const out: Pt[][] = [];
  for (let i = 0; i < n; i++) {
    const a = rays[i];
    const c = rays[(i + 1) % n];
    const det = a.plus[0] * -c.minus[1] - a.plus[1] * -c.minus[0];
    if (Math.abs(det) < 1e-9) continue;
    const dx = c.m[0] - a.m[0];
    const dy = c.m[1] - a.m[1];
    const t = (dx * -c.minus[1] - dy * -c.minus[0]) / det;
    const X: Pt = [a.m[0] + a.plus[0] * t, a.m[1] + a.plus[1] * t];
    out.push([a.m, X, c.m]);
  }
  return out;
}

export function lattice(_seed: number, sig: Signature) {
  const S = 120;
  const b = new Board(S, S, { kind: "rect", radius: 6 });
  const p = 21.6;
  const a = p / (1 + Math.SQRT2);
  const Ro = a / (2 * Math.sin(Math.PI / 8));
  const Rs = a / Math.SQRT2;
  const theta = (67.5 * Math.PI) / 180;
  const octCenters: Pt[] = [];
  const sqCenters: Pt[] = [];
  for (let j = -4; j <= 4; j++)
    for (let i = -4; i <= 4; i++) {
      octCenters.push([S / 2 + i * p, S / 2 + j * p]);
      sqCenters.push([S / 2 + (i + 0.5) * p, S / 2 + (j + 0.5) * p]);
    }
  for (const c of octCenters) if (b.inside(c, 9)) b.hole(c, 0.9, 2, 0.4);
  cornerHoles(b, 9);
  const tiles: Pt[][] = [
    ...octCenters.map((c) =>
      Array.from({ length: 8 }, (_, k) => {
        const t = Math.PI / 8 + (k * Math.PI) / 4;
        return [c[0] + Math.cos(t) * Ro, c[1] + Math.sin(t) * Ro] as Pt;
      }),
    ),
    ...sqCenters.map((c) =>
      Array.from({ length: 4 }, (_, k) => {
        const t = (k * Math.PI) / 2;
        return [c[0] + Math.cos(t) * Rs, c[1] + Math.sin(t) * Rs] as Pt;
      }),
    ),
  ];
  for (const t of tiles) b.stroke("top", "copper", [...t, t[0]], 0.3, { margin: 6.2 });
  for (const t of tiles) for (const seg of hankin(t, theta)) b.stroke("top", "gold", seg, 0.8, { margin: 6.2 });
  for (const c of sqCenters) if (b.inside(c, 8)) b.dot("top", "gold", c, 1.1);
  const frame = roundedRect(S, S, 6, 4.2);
  b.stroke("top", "gold", [...frame, frame[0]], 0.5);
  signBack(b, sig);
  return b.finish();
}

export function sediment(seed: number, sig: Signature) {
  const W = 160;
  const H = 80;
  const b = new Board(W, H, { kind: "rect", radius: 3 });
  const rand = rng(seed);
  cornerHoles(b, 4.5);
  const n = fbm(seed, 4, 2, 0.5);
  const N = 30;
  const xs: number[] = [];
  for (let x = 8.5; x <= 146.5; x += 0.5) xs.push(x);
  // Bed thickness pinches and swells along the board; every bed stays at least 1 mm thick.
  const raw: number[][] = [xs.map(() => 0)];
  for (let i = 0; i < N; i++) {
    raw.push(xs.map((x, k) => raw[i][k] + 1 + 3.6 * Math.pow(0.5 + 0.5 * n(x * 0.017 + i * 0.05, i * 0.31), 2.2)));
  }
  // The stack is taller than the board so the fault can drop it without leaving a gap.
  const top = -6;
  const span = H + 12;
  // A normal fault: the block east of it has slid down the fault plane, so beds step down across it.
  const throwMm = 6.5;
  const slope = 0.42;
  const gap = 0.7;
  const faultX = (y: number) => 96 + slope * (y - H / 2);
  const frame = { x0: 8, y0: 3.5, x1: 146.8, y1: H - 3.5 };
  const inFrame = (p: Pt) => p[0] >= frame.x0 && p[0] <= frame.x1 && p[1] >= frame.y0 && p[1] <= frame.y1;
  const lines: Pt[][] = raw.map((row) => row.map((v, k) => [xs[k], top + (v * span) / raw[N][k]] as Pt));
  const west = (l: Pt[]) => l.filter(([x, y]) => x < faultX(y) - gap);
  const east = (l: Pt[]) => l.filter(([x, y]) => x > faultX(y) + gap).map(([x, y]) => [x + slope * throwMm, y + throwMm] as Pt);
  const halves = (l: Pt[]) => [west(l), east(l)].filter((h) => h.length > 1);
  const between = (upper: Pt[], lower: Pt[], f: number) => upper.map((p, k) => [p[0], p[1] + (lower[k][1] - p[1]) * f] as Pt);
  const inset = (l: Pt[], d: number) => l.map(([x, y]) => [x, y + d] as Pt);
  const draw = (pts: Pt[], ink: "gold" | "bare" | "copper", w: number) => {
    for (const run of b.clip(pts, inFrame)) b.stroke("top", ink, run, w);
  };
  const beds: { i: number; k: number; thick: number }[] = [];
  for (let i = 0; i < N; i++) {
    const r = rand();
    const upper = lines[i];
    const lower = lines[i + 1];
    if (r < 0.45) {
      // Beds are filled only where they lie wholly inside the frame; edge beds keep just their lines.
      for (const side of [west, east]) {
        const u = side(inset(upper, 0.4));
        const d = side(inset(lower, -0.4));
        if (u.length < 2 || d.length < 2) continue;
        const poly = [...u, ...d.reverse()];
        if (poly.every((p) => inFrame(p) && b.allowed("top", p, 0.3))) b.fill("top", "copper", poly);
      }
      let best = 0;
      xs.forEach((x, k) => {
        const t = lower[k][1] - upper[k][1];
        const y = upper[k][1];
        if (x > 14 && x < faultX(y) - 9 && y > 6 && lower[k][1] < H - 6 && t > lower[best][1] - upper[best][1]) best = k;
      });
      beds.push({ i, k: best, thick: lower[best][1] - upper[best][1] });
    } else if (r < 0.6) {
      for (const h of halves(between(upper, lower, 0.5))) draw(h, "gold", 0.45);
    } else if (r < 0.72) {
      for (const h of halves(between(upper, lower, 0.5))) draw(h, "bare", 0.35);
    }
  }
  for (const l of lines.slice(1, -1)) for (const h of halves(l)) draw(h, "copper", 0.2);
  draw(
    Array.from({ length: 200 }, (_, i) => {
      const y = -4 + ((H + 8) * i) / 199;
      return [faultX(y), y] as Pt;
    }),
    "bare",
    0.3,
  );
  // Ammonites go in the thickest copper beds, west of the fault where the beds are whole.
  for (const bed of beds.sort((p, q) => q.thick - p.thick).slice(0, 4)) {
    if (bed.thick < 3.4) break;
    const c: Pt = [xs[bed.k], (lines[bed.i][bed.k][1] + lines[bed.i + 1][bed.k][1]) / 2];
    const rMax = Math.min(bed.thick / 2 - 0.75, 3.4);
    const turns = Math.max(2, Math.floor(rMax / 0.7));
    const spiral: Pt[] = [];
    for (let t = 0.6; t <= turns * TAU; t += 0.06) {
      const rr = (rMax * t) / (turns * TAU);
      spiral.push([c[0] + Math.cos(t) * rr, c[1] + Math.sin(t) * rr]);
    }
    b.stroke("top", "gold", spiral, 0.3);
  }
  b.stroke("top", "silk", [[149.5, 4], [149.5, H - 4]], 0.2);
  for (let y = 4, i = 0; y <= H - 4 + 1e-6; y += 4, i++) {
    b.stroke("top", "silk", [[149.5, y], [i % 5 === 0 ? 152.5 : 151.2, y]], 0.2);
    if (i % 5 === 0) b.text("top", "silk", String(i * 4), [153.4, y + 0.7], 1.4, { weight: 0.18 });
  }
  signBack(b, sig);
  return b.finish();
}
