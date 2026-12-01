import pcbStackup from "pcb-stackup";
import whatsThatGerber from "whats-that-gerber";
import type { Finish, MaskColor, SilkColor } from "./pieces";

/** How each mask colour reads over bare substrate and over copper, tuned against photos of real boards. */
const MASKS: Record<MaskColor, { sm: string; fr4: string; cu: string; matte: boolean }> = {
  "Matte black": { sm: "rgba(16, 16, 17, 0.8)", fr4: "#1e1a12", cu: "#b9a06a", matte: true },
  Black: { sm: "rgba(8, 8, 9, 0.82)", fr4: "#1e1a12", cu: "#b9a06a", matte: false },
  White: { sm: "rgba(246, 244, 238, 0.86)", fr4: "#c9b98e", cu: "#8f7a48", matte: false },
  Blue: { sm: "rgba(12, 44, 122, 0.8)", fr4: "#3d3a2a", cu: "#e0b765", matte: false },
  Red: { sm: "rgba(148, 14, 22, 0.8)", fr4: "#3f2e1e", cu: "#e8b562", matte: false },
  Purple: { sm: "rgba(70, 24, 112, 0.8)", fr4: "#382d22", cu: "#e2b466", matte: false },
  Green: { sm: "rgba(10, 86, 42, 0.78)", fr4: "#4a4628", cu: "#e2bd68", matte: false },
  "Matte green": { sm: "rgba(26, 66, 40, 0.82)", fr4: "#3c3a24", cu: "#d6b064", matte: true },
  Yellow: { sm: "rgba(224, 184, 22, 0.82)", fr4: "#7a6a3c", cu: "#a5772a", matte: false },
};

/** Substrate as it looks where the mask is opened over no copper: pale, slightly translucent FR-4. */
const BARE_FR4 = "#d9c99a";

const SILK: Record<SilkColor, string> = { White: "#f3f1ea", Black: "#141414", Yellow: "#f1d23a" };
const FINISH: Record<Finish, string[]> = {
  ENIG: ["#f6e2a4", "#d1a54d", "#f2d68d", "#b88a34", "#ecd08a"],
  "HASL lead free": ["#f1f3f4", "#a9aeb2", "#e3e6e8", "#9aa0a5", "#dfe2e4"],
};

export interface Look {
  mask: MaskColor;
  silk: SilkColor;
  finish: Finish;
}

export interface LayerReport {
  filename: string;
  type: string | null;
  side: string | null;
}

export interface Render {
  top: string;
  bottom: string;
  widthMm: number;
  heightMm: number;
  layers: LayerReport[];
}

export function colorsFor(look: Look) {
  const m = MASKS[look.mask] ?? MASKS.Green;
  const finish = FINISH[look.finish] ?? FINISH.ENIG;
  return { fr4: m.fr4, cu: m.cu, cf: finish[1], sm: m.sm, ss: SILK[look.silk] ?? SILK.White, sp: "#999", out: "#000" };
}

/**
 * pcb-stackup draws flat colours. This adds what makes a board look like an object: a metallic
 * gradient on the finish, a raised edge on copper under the mask, pale substrate where the mask is
 * opened over no copper, and a fine grain in the mask.
 */
export function enhance(svg: string, look: Look) {
  const root = /<svg[^>]*\sid="([^"]+)"[^>]*viewBox="0 0 (\d+(?:\.\d+)?) (\d+(?:\.\d+)?)"/.exec(svg);
  if (!root) return svg;
  const [, side, w, h] = root;
  const prefix = side.replace(/_(top|bottom)$/, "");
  const m = MASKS[look.mask] ?? MASKS.Green;
  const stops = (FINISH[look.finish] ?? FINISH.ENIG)
    .map((c, i, all) => `<stop offset="${(i / (all.length - 1)).toFixed(2)}" stop-color="${c}"/>`)
    .join("");
  const grain = m.matte ? 0.16 : 0.07;
  const defs =
    `<linearGradient id="${side}_gold" gradientUnits="userSpaceOnUse" x1="0" y1="${h}" x2="${w}" y2="0">${stops}</linearGradient>` +
    `<mask id="${side}_open"><g fill="#fff" stroke="#fff"><use xlink:href="#${side}_soldermask"/></g></mask>` +
    `<filter id="${side}_grain" filterUnits="userSpaceOnUse" x="0" y="0" width="${w}" height="${h}">` +
    `<feTurbulence type="fractalNoise" baseFrequency="0.006" numOctaves="2" seed="3"/>` +
    `<feColorMatrix type="saturate" values="0"/></filter>`;
  let out = svg.replace("<defs>", `<defs>${defs}`);
  const cu = `<use xlink:href="#${side}_copper" fill="currentColor" stroke="currentColor" class="${prefix}_cu"/>`;
  const relief =
    `<rect x="0" y="0" width="${w}" height="${h}" fill="${BARE_FR4}" mask="url(#${side}_open)"/>` +
    `<use xlink:href="#${side}_copper" transform="translate(110,-110)" fill="#000" stroke="#000" opacity="0.45"/>` +
    `<use xlink:href="#${side}_copper" transform="translate(-80,80)" fill="#fff" stroke="#fff" opacity="0.28"/>`;
  out = out.replace(cu, relief + cu);
  out = out.replace(
    `fill="currentColor" stroke="currentColor" class="${prefix}_cf"`,
    `fill="url(#${side}_gold)" stroke="url(#${side}_gold)" class="${prefix}_cf"`,
  );
  const smRect = new RegExp(`(<rect x="0" y="0" width="${w}" height="${h}" fill="currentColor" class="${prefix}_sm"/>)`);
  out = out.replace(smRect, `$1<rect x="0" y="0" width="${w}" height="${h}" filter="url(#${side}_grain)" opacity="${grain}"/>`);
  return out;
}

export function identify(filenames: string[]): LayerReport[] {
  const found = whatsThatGerber(filenames) as Record<string, { type: string | null; side: string | null }>;
  return filenames.map((filename) => ({ filename, type: found[filename]?.type ?? null, side: found[filename]?.side ?? null }));
}

export async function renderBoard(files: Record<string, string | Uint8Array>, look: Look, id: string): Promise<Render> {
  const names = Object.keys(files);
  const layers = identify(names)
    .filter((l) => l.type && l.type !== "drawing")
    .map((l) => ({
      filename: l.filename,
      type: l.type!,
      side: l.side!,
      gerber: typeof files[l.filename] === "string" ? (files[l.filename] as string) : Buffer.from(files[l.filename] as Uint8Array),
    }));
  const stackup = await pcbStackup(layers, { id, color: colorsFor(look), outlineGapFill: 0.05 });
  const units = stackup.top.units === "in" ? 25.4 : 1;
  return {
    top: enhance(stackup.top.svg as string, look),
    bottom: enhance(stackup.bottom.svg as string, look),
    widthMm: stackup.top.width * units,
    heightMm: stackup.top.height * units,
    layers: identify(names),
  };
}
