import { apiJson, apiOptions } from "@/lib/api";
import { buildBom } from "@/lib/bom";
import { sanitizeDesign } from "@/lib/design-check";

export function OPTIONS() {
  return apiOptions();
}

export async function POST(request: Request) {
  const body = await readBody(request);
  if (!body) return apiJson({ demo: true, error: "bad_json" }, 400);
  const design = sanitizeDesign(body.design);
  if (!design) return apiJson({ demo: true, error: "invalid_design" }, 400);
  return apiJson({ demo: true, bom: buildBom(design) });
}

async function readBody(request: Request) {
  try {
    return (await request.json()) as { design?: unknown };
  } catch {
    return null;
  }
}
