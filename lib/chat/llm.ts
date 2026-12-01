import { sanitizeDesign } from "../design-check";
import type { Design } from "../types";

export async function askModel(message: string, design: Design | null) {
  const key = process.env.PHOSPHOR_LLM_API_KEY;
  if (!key) return null;
  const base = (process.env.PHOSPHOR_LLM_BASE_URL || "https://api.openai.com/v1").replace(/\/$/, "");
  const model = process.env.PHOSPHOR_LLM_MODEL || "gpt-4o-mini";
  const response = await fetch(`${base}/chat/completions`, {
    method: "POST",
    headers: {
      authorization: `Bearer ${key}`,
      "content-type": "application/json",
    },
    body: JSON.stringify({
      model,
      temperature: 0.4,
      response_format: { type: "json_object" },
      messages: [
        {
          role: "system",
          content: `You are the design assistant inside Phosphor, a studio for live LED circuit-board art.
Reply with JSON only: {"reply": string, "design": object | null}.
Use design: null when you are only talking. When you change the board, return the full design object, keeping the same schema as the current design (kind, template, templateArgs, widthMm, heightMm, mask, drive, dataSource, firmware, elements, motion).
Coordinates are millimetres. Do not invent Gerbers. Prices are not your job.
Templates: ttc, nyc, chicago, vienna, generic-transit, us-weather, city-weather, dashboard, bird.
The Toronto TTC board is the default. Trains in the preview are simulated.
Keep replies to two short sentences, specific, no cheerleading.`,
        },
        {
          role: "user",
          content: JSON.stringify({
            message,
            current: design,
          }),
        },
      ],
    }),
    signal: AbortSignal.timeout(12000),
  });
  if (!response.ok) {
    throw new Error(`model ${response.status}`);
  }
  const payload = (await response.json()) as {
    choices?: Array<{ message?: { content?: string } }>;
  };
  const content = payload.choices?.[0]?.message?.content;
  if (!content) return null;
  const parsed = JSON.parse(content) as { reply?: string; design?: unknown };
  const reply = typeof parsed.reply === "string" ? parsed.reply : null;
  if (!reply) return null;
  if (parsed.design == null) return { reply, design: null as Design | null };
  const next = sanitizeDesign(parsed.design);
  if (!next) return { reply, design: null as Design | null };
  return { reply, design: next };
}
