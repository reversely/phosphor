export interface Pt {
  x: number;
  y: number;
}

export function dist(a: Pt, b: Pt) {
  return Math.hypot(b.x - a.x, b.y - a.y);
}

export function sampleEven(pts: Pt[], n: number): Pt[] {
  if (pts.length === 0) return [];
  if (n <= 1) return [{ ...pts[0] }];
  const lengths = [0];
  for (let i = 1; i < pts.length; i++) {
    lengths.push(lengths[i - 1] + dist(pts[i - 1], pts[i]));
  }
  const total = lengths[lengths.length - 1] || 1;
  const out: Pt[] = [];
  for (let i = 0; i < n; i++) {
    const target = (total * i) / (n - 1);
    let seg = 1;
    while (seg < lengths.length - 1 && lengths[seg] < target) seg++;
    const span = lengths[seg] - lengths[seg - 1] || 1;
    const u = (target - lengths[seg - 1]) / span;
    const a = pts[seg - 1];
    const b = pts[seg];
    out.push({
      x: round(a.x + (b.x - a.x) * u),
      y: round(a.y + (b.y - a.y) * u),
    });
  }
  return out;
}

export function round(n: number) {
  return Math.round(n * 10) / 10;
}

export function clamp(n: number, min: number, max: number) {
  return Math.max(min, Math.min(max, n));
}
