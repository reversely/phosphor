import { pieceFacts, summary } from "@/lib/market/catalog";
import { getPiece, PIECES } from "@/lib/market/pieces";

export function generateStaticParams() {
  return PIECES.map((p) => ({ id: p.id }));
}

export async function GET(_req: Request, ctx: RouteContext<"/api/pieces/[id]">) {
  const { id } = await ctx.params;
  const piece = getPiece(id);
  if (!piece) return Response.json({ error: "not_found", id }, { status: 404 });
  return Response.json(
    { sample: true, ...summary(piece), facts: await pieceFacts(id), files: `/api/pieces/${id}/files` },
    { headers: { "access-control-allow-origin": "*" } },
  );
}
