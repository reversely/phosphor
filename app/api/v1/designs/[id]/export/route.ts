import { apiJson } from "@/lib/api";
import { getSample } from "@/lib/boards";
import { serveExport } from "@/lib/serve-export";

export async function GET(request: Request, ctx: { params: Promise<{ id: string }> }) {
  const { id } = await ctx.params;
  const design = getSample(id);
  if (!design) return apiJson({ demo: true, error: "not_found", id }, 404);
  const format = new URL(request.url).searchParams.get("format");
  return serveExport(design, format);
}
