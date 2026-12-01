import { apiJson, apiOptions } from "@/lib/api";
import { interpret } from "@/lib/chat/interpret";
import { askModel } from "@/lib/chat/llm";
import { sanitizeDesign } from "@/lib/design-check";
import type { Design } from "@/lib/types";

export function OPTIONS() {
  return apiOptions();
}

export async function POST(request: Request) {
  let body: { message?: string; design?: unknown };
  try {
    body = await request.json();
  } catch {
    return apiJson({ demo: true, error: "bad_json" }, 400);
  }
  const message = body.message?.trim();
  if (!message) return apiJson({ demo: true, error: "message_required" }, 400);

  let design: Design | null = null;
  if (body.design != null) {
    design = sanitizeDesign(body.design);
    if (!design) return apiJson({ demo: true, error: "invalid_design" }, 400);
  }

  if (process.env.PHOSPHOR_LLM_API_KEY) {
    try {
      const llm = await askModel(message, design);
      if (llm) return apiJson({ demo: true, source: "llm", fallback: false, ...llm });
    } catch {
      const ruled = interpret(message, design);
      return apiJson({ demo: true, source: "rules", fallback: true, ...ruled });
    }
  }

  const ruled = interpret(message, design);
  return apiJson({ demo: true, source: "rules", fallback: false, ...ruled });
}
