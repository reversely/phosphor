import { apiFile, apiJson } from "./api";
import { artworkSvg, bomCsv, designFilename, designSpec, firmwareStub, gerberNote } from "./export-files";
import type { Design } from "./types";

export function serveExport(design: Design, format: string | null) {
  const spec = designSpec(design);
  switch (format) {
    case "csv":
      return apiFile(bomCsv(design), designFilename(design, "csv"), "text/csv; charset=utf-8");
    case "firmware":
    case "ino":
      return apiFile(firmwareStub(design), designFilename(design, "ino"), "text/plain; charset=utf-8");
    case "svg":
      return apiFile(artworkSvg(design), designFilename(design, "svg"), "image/svg+xml");
    case "gerber":
      return apiFile(gerberNote(design), designFilename(design, "txt"), "text/plain; charset=utf-8");
    default:
      return apiJson(spec);
  }
}
