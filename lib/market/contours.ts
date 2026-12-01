import type { Pt } from "./gerber";

/**
 * Marching squares over a sampled field, stitched into continuous polylines per level.
 * Returns one array of polylines per level. A polyline whose first and last points match is closed.
 */
export function contours(
  field: (x: number, y: number) => number,
  box: { x0: number; y0: number; x1: number; y1: number },
  step: number,
  levels: number[],
): Pt[][][] {
  const nx = Math.floor((box.x1 - box.x0) / step) + 1;
  const ny = Math.floor((box.y1 - box.y0) / step) + 1;
  const v = new Float64Array(nx * ny);
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) v[j * nx + i] = field(box.x0 + i * step, box.y0 + j * step);

  const at = (i: number, j: number) => v[j * nx + i];
  const px = (i: number) => box.x0 + i * step;
  const py = (j: number) => box.y0 + j * step;

  return levels.map((t) => {
    const hKey = (i: number, j: number) => (j * nx + i) * 2;
    const vKey = (i: number, j: number) => (j * nx + i) * 2 + 1;
    const point = new Map<number, Pt>();
    const edgePoint = (key: number, i: number, j: number, horizontal: boolean): number => {
      if (!point.has(key)) {
        const a = at(i, j);
        const b = horizontal ? at(i + 1, j) : at(i, j + 1);
        const f = b === a ? 0.5 : (t - a) / (b - a);
        point.set(key, horizontal ? [px(i) + f * step, py(j)] : [px(i), py(j) + f * step]);
      }
      return key;
    };

    const segs: [number, number][] = [];
    for (let j = 0; j < ny - 1; j++) {
      for (let i = 0; i < nx - 1; i++) {
        const a = at(i, j) > t ? 8 : 0;
        const b = at(i + 1, j) > t ? 4 : 0;
        const c = at(i + 1, j + 1) > t ? 2 : 0;
        const d = at(i, j + 1) > t ? 1 : 0;
        const idx = a | b | c | d;
        if (idx === 0 || idx === 15) continue;
        const T = () => edgePoint(hKey(i, j), i, j, true);
        const B = () => edgePoint(hKey(i, j + 1), i, j + 1, true);
        const L = () => edgePoint(vKey(i, j), i, j, false);
        const R = () => edgePoint(vKey(i + 1, j), i + 1, j, false);
        switch (idx) {
          case 1: case 14: segs.push([L(), B()]); break;
          case 2: case 13: segs.push([B(), R()]); break;
          case 3: case 12: segs.push([L(), R()]); break;
          case 4: case 11: segs.push([T(), R()]); break;
          case 6: case 9: segs.push([T(), B()]); break;
          case 7: case 8: segs.push([L(), T()]); break;
          case 5: segs.push([T(), R()], [L(), B()]); break;
          case 10: segs.push([L(), T()], [B(), R()]); break;
        }
      }
    }

    const byKey = new Map<number, number[]>();
    segs.forEach(([p, q], s) => {
      for (const k of [p, q]) {
        const list = byKey.get(k);
        if (list) list.push(s);
        else byKey.set(k, [s]);
      }
    });
    const used = new Uint8Array(segs.length);
    const next = (key: number) => {
      for (const s of byKey.get(key) ?? []) {
        if (used[s]) continue;
        used[s] = 1;
        const [p, q] = segs[s];
        return p === key ? q : p;
      }
      return -1;
    };

    const lines: Pt[][] = [];
    for (let s = 0; s < segs.length; s++) {
      if (used[s]) continue;
      used[s] = 1;
      const keys = [segs[s][0], segs[s][1]];
      for (let k = next(keys[keys.length - 1]); k >= 0; k = next(k)) keys.push(k);
      const back: number[] = [];
      for (let k = next(keys[0]); k >= 0; k = next(k)) back.push(k);
      const all = [...back.reverse(), ...keys];
      lines.push(all.map((k) => point.get(k)!));
    }
    return lines;
  });
}
