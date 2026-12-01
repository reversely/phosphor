import { apiJson } from "@/lib/api";

export function GET() {
  return apiJson({
    name: "phosphor",
    demo: true,
    description:
      "Design live LED circuit-board art and export a BOM, placement, and firmware stub an agent can order from.",
    tools: [
      {
        name: "list_designs",
        method: "GET",
        path: "/api/v1/designs",
      },
      {
        name: "get_design",
        method: "GET",
        path: "/api/v1/designs/:id",
      },
      {
        name: "export_sample",
        method: "GET",
        path: "/api/v1/designs/:id/export",
        query: { format: ["json", "csv", "firmware", "svg", "gerber"] },
      },
      {
        name: "bom",
        method: "POST",
        path: "/api/v1/bom",
        body: { design: "Phosphor design object" },
      },
      {
        name: "export_design",
        method: "POST",
        path: "/api/v1/export",
        body: { design: "Phosphor design object", format: "json | csv | firmware | svg | gerber" },
      },
      {
        name: "design_chat",
        method: "POST",
        path: "/api/v1/chat",
        body: { message: "string", design: "current design or null" },
        notes: "Uses a model only when PHOSPHOR_LLM_API_KEY is set. Otherwise a template guide replies.",
      },
    ],
  });
}
