import { cacheLife } from "next/cache";
import { buildPackage, orderSettings } from "./package";
import { getPiece, LICENCES, PIECES, type Piece, pieceFiles } from "./pieces";
import { renderBoard } from "./render";

/** What a page or client component needs about a piece. Plain data, safe to pass to the browser. */
export type PieceSummary = Omit<Piece, "build" | "seed">;

export function summary(piece: Piece): PieceSummary {
  const rest: Partial<Piece> = { ...piece };
  delete rest.build;
  delete rest.seed;
  return rest as PieceSummary;
}

export function allSummaries() {
  return PIECES.map(summary);
}

const LAYER_NAMES: Record<string, string> = {
  GTL: "Top copper",
  GTS: "Top solder mask",
  GTO: "Top silkscreen",
  GBL: "Bottom copper",
  GBS: "Bottom solder mask",
  GBO: "Bottom silkscreen",
  GKO: "Board outline",
  DRL: "Drill",
};

export function layerName(filename: string) {
  if (/NPTH\.DRL$/i.test(filename)) return "Unplated holes";
  if (/\.DRL$/i.test(filename)) return "Plated holes";
  if (/README/i.test(filename)) return "Order settings and licence";
  return LAYER_NAMES[filename.split(".").pop()!.toUpperCase()] ?? "Other";
}

export async function pieceRender(id: string) {
  "use cache";
  cacheLife("max");
  const piece = getPiece(id);
  if (!piece) return null;
  const r = await renderBoard(pieceFiles(piece), piece, piece.id);
  return { top: r.top, bottom: r.bottom };
}

export async function pieceFacts(id: string) {
  "use cache";
  cacheLife("max");
  const piece = getPiece(id);
  if (!piece) return null;
  const files = pieceFiles(piece);
  const zip = buildPackage(piece);
  const count = (body: string | undefined) => (body ? body.split("\n").filter((l) => /^X-?\d/.test(l)).length : 0);
  const drills = Object.entries(files).filter(([n]) => /\.DRL$/i.test(n));
  return {
    zipBytes: zip.length,
    files: [
      ...Object.entries(files).map(([name, body]) => ({ name, layer: layerName(name), bytes: body.length })),
      { name: "README-ORDER.txt", layer: layerName("README-ORDER.txt"), bytes: 0 },
    ],
    platedHoles: count(drills.find(([n]) => !/NPTH/i.test(n))?.[1]),
    unplatedHoles: count(drills.find(([n]) => /NPTH/i.test(n))?.[1]),
    order: orderSettings(piece),
    licence: LICENCES[piece.licence],
  };
}

export type PieceFacts = NonNullable<Awaited<ReturnType<typeof pieceFacts>>>;
