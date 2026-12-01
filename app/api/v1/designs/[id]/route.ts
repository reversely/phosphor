import { apiJson } from "@/lib/api";
import { getSample } from "@/lib/boards";
import { designSpec } from "@/lib/export-files";

export async function GET(_request: Request, ctx: { params: Promise<{ id: string }> }) {
  const { id } = await ctx.params;
  const design = getSample(id);
  if (!design) return apiJson({ demo: true, error: "not_found", id }, 404);
  return apiJson(designSpec(design));
}
