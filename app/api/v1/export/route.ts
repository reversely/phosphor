import { apiJson, apiOptions } from "@/lib/api";
import { sanitizeDesign } from "@/lib/design-check";
import { serveExport } from "@/lib/serve-export";

export function OPTIONS() {
  return apiOptions();
}

export async function POST(request: Request) {
  let body: { design?: unknown; format?: string };
  try {
    body = await request.json();
  } catch {
    return apiJson({ demo: true, error: "bad_json" }, 400);
  }
  const design = sanitizeDesign(body.design);
  if (!design) return apiJson({ demo: true, error: "invalid_design" }, 400);
  return serveExport(design, body.format ?? "json");
}
