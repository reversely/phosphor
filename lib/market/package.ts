import { strToU8, zipSync } from "fflate";
import { EXTRA_CHARGE_MASKS, fileBase, LICENCES, type Piece, pieceFiles } from "./pieces";

/** The order settings a buyer enters on PCBWay's quote page, in the order the form asks for them. */
export interface OrderSetting {
  field: string;
  value: string;
  note?: string;
}

/** Field names and values are written as PCBWay's quote form shows them, so buyers can find them. */
export function orderSettings(piece: Piece): OrderSetting[] {
  return [
    { field: "Board type", value: "Single pieces" },
    { field: "Size", value: `${piece.widthMm} × ${piece.heightMm} mm` },
    { field: "Quantity", value: "5", note: "The minimum." },
    { field: "Layers", value: "2 Layers" },
    { field: "Material", value: "FR-4" },
    { field: "Thickness", value: "1.6" },
    { field: "Min track/spacing", value: "6/6mil" },
    { field: "Min hole size", value: "0.3mm ↑" },
    { field: "Solder mask", value: piece.mask, note: EXTRA_CHARGE_MASKS.includes(piece.mask) ? "PCBWay charges extra for this colour." : undefined },
    { field: "Silkscreen", value: piece.silk },
    { field: "Surface finish", value: piece.finish === "ENIG" ? "Immersion gold(ENIG)" : "HASL lead free" },
    { field: "Via process", value: "Vias not covered" },
    { field: "Finished copper", value: "1 oz Cu" },
    { field: "Remove product No.", value: "Yes", note: "Costs a little extra. Keeps PCBWay's order number off the art." },
  ];
}

export function readme(piece: Piece) {
  const lic = LICENCES[piece.licence];
  const rows = orderSettings(piece)
    .map((s) => `  ${s.field.padEnd(20)} ${s.value}${s.note ? `   ${s.note}` : ""}`)
    .join("\n");
  return `${piece.title}
by ${piece.maker.name}

${piece.line}

HOW TO HAVE IT MADE
1. Go to pcbway.com and open the PCB instant quote.
2. Upload this zip as it is. Don't unzip it.
3. Set the options below, then add to cart.

${rows}

The outline is in ${fileBase(piece)}.GKO. Drill files end in .DRL.
Mask openings sit 0.05 mm inside the copper on purpose, so the gold edges stay crisp.
If PCBWay's engineers ask about isolated copper or copper with no nets: this board is art,
with no circuit, and that is expected.

LICENCE
${lic.label}. ${lic.detail}

Phosphor sample listing. Files generated ${piece.year}.
`;
}

export function buildPackage(piece: Piece): Uint8Array {
  const files = pieceFiles(piece);
  const entries: Record<string, Uint8Array> = {};
  for (const [name, body] of Object.entries(files)) entries[name] = strToU8(body);
  entries["README-ORDER.txt"] = strToU8(readme(piece));
  return zipSync(entries, { level: 9, mtime: new Date(Date.UTC(piece.year, 0, 1)) });
}
