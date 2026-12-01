/**
 * Writes every sample piece's fabrication files, order zip and top/bottom renders to a folder,
 * so they can be checked with tools outside this app.
 *
 *   npx tsx scripts/export-pieces.ts OUT_DIR [piece-id ...]
 */
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { buildPackage } from "../lib/market/package";
import { PIECES, pieceFiles } from "../lib/market/pieces";
import { renderBoard } from "../lib/market/render";

async function main() {
  const [out, ...only] = process.argv.slice(2);
  if (!out) throw new Error("usage: export-pieces.ts OUT_DIR [piece-id ...]");
  mkdirSync(out, { recursive: true });
  for (const piece of PIECES.filter((p) => only.length === 0 || only.includes(p.id))) {
    const t0 = performance.now();
    const files = pieceFiles(piece);
    const t1 = performance.now();
    const dir = join(out, piece.id);
    mkdirSync(dir, { recursive: true });
    for (const [name, body] of Object.entries(files)) writeFileSync(join(dir, name), body);
    const zip = buildPackage(piece);
    writeFileSync(join(out, `${piece.id}.zip`), zip);
    const render = await renderBoard(files, piece, piece.id);
    const t2 = performance.now();
    writeFileSync(join(out, `${piece.id}-top.svg`), render.top);
    writeFileSync(join(out, `${piece.id}-bottom.svg`), render.bottom);
    const sizes = Object.entries(files)
      .map(([n, b]) => `${n.split(".").pop()}:${(b.length / 1024).toFixed(0)}k`)
      .join(" ");
    console.log(
      `${piece.id.padEnd(14)} gen ${(t1 - t0).toFixed(0)}ms render ${(t2 - t1).toFixed(0)}ms ` +
        `zip ${(zip.length / 1024).toFixed(0)}k svg ${(render.top.length / 1024).toFixed(0)}k ` +
        `size ${render.widthMm.toFixed(1)}×${render.heightMm.toFixed(1)}mm | ${sizes}`,
    );
  }
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
