import { apiJson } from "@/lib/api";
import { samples } from "@/lib/boards";
import { designSpec } from "@/lib/export-files";

export function GET() {
  return apiJson({
    demo: true,
    catalog: "phosphor",
    note: "Sample designs. Trains and weather are simulated. Prices are estimates.",
    count: samples.length,
    designs: samples.map((design) => designSpec(design)),
  });
}
