import { goldenAngle, interference, lattice, meander, sediment, selene, tidewater, undertow, type Signature } from "./art";
import type { Board } from "./board";

/** Solder mask colours as PCBWay's order form names them. */
export type MaskColor = "Green" | "Red" | "Yellow" | "Blue" | "White" | "Black" | "Purple" | "Matte black" | "Matte green";
export type SilkColor = "White" | "Black" | "Yellow";
export type Finish = "ENIG" | "HASL lead free";

export type Licence = "personal" | "small-run" | "open";

export const LICENCES: Record<Licence, { label: string; detail: string }> = {
  personal: { label: "Personal build", detail: "Order boards for yourself. Don't resell the boards or the files." },
  "small-run": { label: "Small run", detail: "Order up to 50 boards and sell them, crediting the maker. Don't resell the files." },
  open: { label: "Open licence", detail: "CC BY-SA 4.0. Build, change and share, crediting the maker, under the same licence." },
};

/** Mask colours PCBWay lists with an extra charge, per its solder mask page. */
export const EXTRA_CHARGE_MASKS: MaskColor[] = ["Purple", "Matte black", "Matte green"];

export interface Maker {
  id: string;
  name: string;
  city: string;
  bio: string;
}

export interface Piece {
  id: string;
  title: string;
  maker: Maker;
  priceUsd: number;
  licence: Licence;
  edition: string;
  year: number;
  line: string;
  story: string;
  technique: string[];
  mask: MaskColor;
  silk: SilkColor;
  finish: Finish;
  widthMm: number;
  heightMm: number;
  shape: "round" | "rect";
  seed: number;
  build: (seed: number, sig: Signature) => Board;
}

const MAKERS: Record<string, Maker> = {
  saltmarsh: { id: "saltmarsh", name: "Saltmarsh Studio", city: "Halifax", bio: "Charts and coastlines in copper. Sample maker." },
  fennel: { id: "fennel", name: "Fennel & Wire", city: "Lisbon", bio: "Growth patterns, drawn the way plants count. Sample maker." },
  halftone: { id: "halftone", name: "Halftone Works", city: "Osaka", bio: "Optical pieces that move when you do. Sample maker." },
  nightshift: { id: "nightshift", name: "Night Shift Boards", city: "Reykjavík", bio: "Skies for walls. Sample maker." },
  tile: { id: "tile", name: "Tile & Trace", city: "Marrakesh", bio: "Old tiling rules, new substrate. Sample maker." },
  driftline: { id: "driftline", name: "Driftline", city: "Portland", bio: "Fields, flows and the paths through them. Sample maker." },
  stratum: { id: "stratum", name: "Stratum Co.", city: "Edinburgh", bio: "Geology at 35 microns. Sample maker." },
};

export const PIECES: Piece[] = [
  {
    id: "tidewater",
    title: "Tidewater",
    maker: MAKERS.saltmarsh,
    priceUsd: 28,
    licence: "personal",
    edition: "Open edition",
    year: 2026,
    line: "A coastline that never existed, charted in gold on matte black.",
    story:
      "Twenty-six contour levels from a seeded noise field. Every fifth is opened to the gold; the rest sit raised under the mask, so the chart shows in relief when light crosses it. Where the ground is steepest, lines give way so none touch. The highest ground is solid gold. The bezel is printed in silkscreen, and there is a hole at north for hanging.",
    technique: ["Contours raised under matte black mask", "Index contours in ENIG gold", "Silkscreen bezel, 5° ticks", "Round 120 mm outline"],
    mask: "Matte black",
    silk: "White",
    finish: "ENIG",
    widthMm: 120,
    heightMm: 120,
    shape: "round",
    seed: 4127,
    build: tidewater,
  },
  {
    id: "golden-angle",
    title: "Golden Angle",
    maker: MAKERS.fennel,
    priceUsd: 22,
    licence: "small-run",
    edition: "Open edition",
    year: 2026,
    line: "377 florets placed the way a sunflower places its seeds: 356 in gold, 21 drilled through.",
    story:
      "Each floret turns 137.508° from the one before. Raised copper under the white mask traces the 21 and 34 spirals your eye finds on its own. The seed head is 21 plated holes. Hold it to a window.",
    technique: ["Gold pads sized by age", "Parastichy spirals raised under white mask", "21 plated through-holes", "Black silkscreen"],
    mask: "White",
    silk: "Black",
    finish: "ENIG",
    widthMm: 100,
    heightMm: 100,
    shape: "rect",
    seed: 377,
    build: goldenAngle,
  },
  {
    id: "interference",
    title: "Interference",
    maker: MAKERS.halftone,
    priceUsd: 18,
    licence: "personal",
    edition: "Open edition",
    year: 2026,
    line: "Two sets of rings, 26 mm apart, and the moiré between them.",
    story:
      "One set of rings is gold, the other is copper under blue mask. Neither pattern holds the curves you see. They only appear where the two meet, and they shift as you walk past.",
    technique: ["Concentric rings at 1.9 mm pitch", "Gold over raised copper", "Two plated origins", "Blue mask"],
    mask: "Blue",
    silk: "White",
    finish: "ENIG",
    widthMm: 140,
    heightMm: 90,
    shape: "rect",
    seed: 26,
    build: interference,
  },
  {
    id: "selene",
    title: "Selene",
    maker: MAKERS.nightshift,
    priceUsd: 34,
    licence: "personal",
    edition: "Open edition",
    year: 2026,
    line: "A waxing gibbous moon in ENIG gold, with a star field in silkscreen.",
    story:
      "The lit side is open gold. The maria and every crater rim are mask left in place, so they read black against the metal, and the larger craters have a shadow on their sunward wall. On the dark side, copper rings under the mask show the craters faintly, like earthshine. Nine stars are drilled through.",
    technique: ["Gold disc with mask-drawn craters", "Raised copper on the dark side", "161 silkscreen stars", "9 plated stars"],
    mask: "Matte black",
    silk: "White",
    finish: "ENIG",
    widthMm: 90,
    heightMm: 130,
    shape: "rect",
    seed: 1969,
    build: selene,
  },
  {
    id: "meander",
    title: "Meander",
    maker: MAKERS.tile,
    priceUsd: 16,
    licence: "open",
    edition: "Open edition",
    year: 2026,
    line: "Eighty-one Truchet tiles, flipped at random, joining into unbroken gold paths.",
    story:
      "Each tile holds two quarter-circles. Turn a tile and the paths reroute, but they always meet the neighbours. The gold runs on a wider copper bed under red mask, so every curve has a raised edge. Sixty-four plated holes sit at the crossings.",
    technique: ["Truchet tiling, 11 mm tiles", "Gold on raised copper", "64 plated holes", "Red mask"],
    mask: "Red",
    silk: "White",
    finish: "ENIG",
    widthMm: 110,
    heightMm: 110,
    shape: "rect",
    seed: 81,
    build: meander,
  },
  {
    id: "undertow",
    title: "Undertow",
    maker: MAKERS.driftline,
    priceUsd: 26,
    licence: "personal",
    edition: "Open edition",
    year: 2026,
    line: "Streamlines from a slow current, ending in gold pads and plated vias.",
    story:
      "Lines are traced through a flow field, held at least a millimetre apart. They look like routing, but they carry nothing. Every seventh line is gold. Most lines that end inside the field land on a gold pad or drop through a via.",
    technique: ["Evenly spaced streamlines", "Raised copper under purple mask", "Gold pads and plated vias", "Silkscreen cartouche"],
    mask: "Purple",
    silk: "White",
    finish: "ENIG",
    widthMm: 150,
    heightMm: 100,
    shape: "rect",
    seed: 3141,
    build: undertow,
  },
  {
    id: "lattice-8",
    title: "Lattice No. 8",
    maker: MAKERS.tile,
    priceUsd: 24,
    licence: "small-run",
    edition: "Open edition",
    year: 2026,
    line: "Eight-pointed stars on an octagon-and-square tiling, in gold on green.",
    story:
      "Drawn with Hankin's polygons-in-contact method at 67.5°. The tiling stays under the mask as a faint raised grid. The stars are gold, and each octagon's centre is drilled through. Classic green mask, as a reminder of what the substrate usually does.",
    technique: ["Hankin strapwork at 67.5°", "4.8.8 tiling raised under mask", "Plated octagon centres", "Green mask"],
    mask: "Green",
    silk: "White",
    finish: "ENIG",
    widthMm: 120,
    heightMm: 120,
    shape: "rect",
    seed: 8,
    build: lattice,
  },
  {
    id: "sediment",
    title: "Sediment",
    maker: MAKERS.stratum,
    priceUsd: 20,
    licence: "personal",
    edition: "Open edition",
    year: 2026,
    line: "Thirty beds of raised copper, gold and bare substrate, broken by a fault, with four ammonites.",
    story:
      "Beds thicken and thin along the board like real rock. Some are copper under the mask, some are a single gold seam, some expose the pale FR-4 itself. A normal fault cuts through, and the beds east of it have slid down its slope. Where a bed is thick enough, a gold ammonite is coiled into it. The depth scale is printed on the right.",
    technique: ["Raised copper beds", "Gold and bare-substrate seams", "A fault drawn in bare substrate", "Gold ammonites", "Matte green mask"],
    mask: "Matte green",
    silk: "White",
    finish: "ENIG",
    widthMm: 160,
    heightMm: 80,
    shape: "rect",
    seed: 541,
    build: sediment,
  },
];

export function getPiece(id: string) {
  return PIECES.find((p) => p.id === id);
}

export function makers() {
  return Object.values(MAKERS);
}

export function fileBase(piece: Pick<Piece, "id">) {
  return piece.id.replace(/[^a-z0-9-]/gi, "");
}

/** The fabrication files for a piece, keyed by filename. Deterministic for a given seed. */
export function pieceFiles(piece: Piece): Record<string, string> {
  const board = piece.build(piece.seed, {
    title: piece.title,
    maker: piece.maker.name,
    edition: piece.edition,
    year: piece.year,
  });
  return board.files(fileBase(piece));
}
