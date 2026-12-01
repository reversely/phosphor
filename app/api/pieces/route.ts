import { allSummaries } from "@/lib/market/catalog";
import { orderSettings } from "@/lib/market/package";
import { getPiece, LICENCES } from "@/lib/market/pieces";

export async function GET() {
  return Response.json(
    {
      sample: true,
      note: "Sample listings. Checkout takes no payment. Files are real Gerber and Excellon drill files.",
      pieces: allSummaries().map((p) => ({
        ...p,
        licence: { id: p.licence, ...LICENCES[p.licence] },
        files: `/api/pieces/${p.id}/files`,
        render: { top: `/api/pieces/${p.id}/render/top`, bottom: `/api/pieces/${p.id}/render/bottom` },
        order: orderSettings(getPiece(p.id)!),
      })),
    },
    { headers: { "access-control-allow-origin": "*" } },
  );
}
