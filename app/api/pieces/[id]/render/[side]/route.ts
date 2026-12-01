import { pieceRender } from "@/lib/market/catalog";
import { PIECES } from "@/lib/market/pieces";

export function generateStaticParams() {
  return PIECES.flatMap((p) => [
    { id: p.id, side: "top" },
    { id: p.id, side: "bottom" },
  ]);
}

/** The finished-board render, drawn from the same files the buyer downloads. */
export async function GET(_req: Request, ctx: RouteContext<"/api/pieces/[id]/render/[side]">) {
  const { id, side } = await ctx.params;
  if (side !== "top" && side !== "bottom") return new Response("side must be top or bottom", { status: 404 });
  const render = await pieceRender(id);
  if (!render) return new Response("not found", { status: 404 });
  return new Response(render[side], {
    headers: { "content-type": "image/svg+xml; charset=utf-8", "cache-control": "public, max-age=31536000, immutable" },
  });
}
