import { buildPackage } from "@/lib/market/package";
import { fileBase, getPiece, PIECES } from "@/lib/market/pieces";

export function generateStaticParams() {
  return PIECES.map((p) => ({ id: p.id }));
}

/** The zip a buyer uploads to PCBWay: Gerbers, drill files and an order sheet. */
export async function GET(_req: Request, ctx: RouteContext<"/api/pieces/[id]/files">) {
  const { id } = await ctx.params;
  const piece = getPiece(id);
  if (!piece) return new Response("not found", { status: 404 });
  const zip = buildPackage(piece);
  return new Response(zip as unknown as BodyInit, {
    headers: {
      "content-type": "application/zip",
      "content-disposition": `attachment; filename="${fileBase(piece)}-gerbers.zip"`,
      "access-control-allow-origin": "*",
    },
  });
}
