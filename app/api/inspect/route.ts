import { strFromU8, unzipSync } from "fflate";
import type { Finish, MaskColor, SilkColor } from "@/lib/market/pieces";
import { identify, renderBoard } from "@/lib/market/render";

const MAX_UPLOAD = 15 * 1024 * 1024;
const MAX_UNZIPPED = 60 * 1024 * 1024;
const MAX_FILES = 80;
const MASKS: MaskColor[] = ["Green", "Red", "Yellow", "Blue", "White", "Black", "Purple", "Matte black", "Matte green"];
const SILKS: SilkColor[] = ["White", "Black", "Yellow"];
const FINISHES: Finish[] = ["ENIG", "HASL lead free"];

const CHECKS = [
  { label: "Board outline", type: "outline", side: "all", required: true },
  { label: "Top copper", type: "copper", side: "top", required: true },
  { label: "Top solder mask", type: "soldermask", side: "top", required: true },
  { label: "Top silkscreen", type: "silkscreen", side: "top", required: false },
  { label: "Bottom copper", type: "copper", side: "bottom", required: false },
  { label: "Bottom solder mask", type: "soldermask", side: "bottom", required: false },
  { label: "Bottom silkscreen", type: "silkscreen", side: "bottom", required: false },
  { label: "Drill", type: "drill", side: "all", required: false },
] as const;

function fail(message: string, status = 400) {
  return Response.json({ error: message }, { status });
}

/**
 * Reads a Gerber zip, says which layers it found and which a fab needs, and renders the board.
 * Nothing is stored: the zip is read in memory and dropped.
 */
export async function POST(request: Request) {
  const url = new URL(request.url);
  const pick = <T extends string>(name: string, options: T[], fallback: T) => {
    const v = url.searchParams.get(name) as T | null;
    return v && options.includes(v) ? v : fallback;
  };
  const look = {
    mask: pick("mask", MASKS, "Matte black"),
    silk: pick("silk", SILKS, "White"),
    finish: pick("finish", FINISHES, "ENIG"),
  };

  const body = new Uint8Array(await request.arrayBuffer());
  if (body.length === 0) return fail("The upload was empty.");
  if (body.length > MAX_UPLOAD) return fail("The zip is over 15 MB.", 413);

  let entries: Record<string, Uint8Array>;
  try {
    let total = 0;
    let count = 0;
    entries = unzipSync(body, {
      filter: (file) => {
        if (file.name.endsWith("/") || file.name.includes("__MACOSX")) return false;
        count += 1;
        total += file.originalSize;
        if (count > MAX_FILES || total > MAX_UNZIPPED) throw new Error("too big");
        return true;
      },
    });
  } catch (e) {
    return fail(e instanceof Error && e.message === "too big" ? "The zip holds too many files or too much data." : "That file isn't a readable zip.");
  }

  const files: Record<string, string> = {};
  for (const [path, data] of Object.entries(entries)) {
    const name = path.split("/").pop()!;
    if (name.startsWith(".")) continue;
    files[name] = strFromU8(data);
  }
  const layers = identify(Object.keys(files));
  const checks = CHECKS.map((c) => {
    const found = layers.find((l) => l.type === c.type && (c.side === "all" || l.side === c.side));
    return { label: c.label, required: c.required, file: found?.filename ?? null };
  });
  const missing = checks.filter((c) => c.required && !c.file).map((c) => c.label);
  const usable = Object.fromEntries(Object.entries(files).filter(([n]) => layers.find((l) => l.filename === n)?.type));

  if (Object.keys(usable).length === 0) {
    return Response.json({ checks, missing, layers, render: null, error: "No Gerber or drill files were recognised in the zip." });
  }

  try {
    const render = await Promise.race([
      renderBoard(usable, look, "upload"),
      new Promise<never>((_, reject) => setTimeout(() => reject(new Error("timeout")), 25000)),
    ]);
    return Response.json({
      checks,
      missing,
      layers,
      look,
      widthMm: Math.round(render.widthMm * 10) / 10,
      heightMm: Math.round(render.heightMm * 10) / 10,
      render: { top: render.top, bottom: render.bottom },
    });
  } catch (e) {
    const reason = e instanceof Error && e.message === "timeout" ? "Rendering took too long." : "The files couldn't be drawn.";
    return Response.json({ checks, missing, layers, render: null, error: reason });
  }
}
