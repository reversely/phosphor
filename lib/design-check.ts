import type { BoardElement, Design, Drive } from "./types";

const KINDS = new Set(["transit", "weather", "dashboard", "art"]);
const TEMPLATES = new Set([
  "ttc",
  "nyc",
  "chicago",
  "vienna",
  "generic-transit",
  "us-weather",
  "city-weather",
  "dashboard",
  "bird",
]);

export function sanitizeDesign(value: unknown): Design | null {
  if (!value || typeof value !== "object") return null;
  const design = value as Design;
  if (!KINDS.has(design.kind) || !TEMPLATES.has(design.template)) return null;
  if (!Array.isArray(design.elements) || design.elements.length === 0) return null;
  if (design.elements.length > 420) return null;
  if (!Number.isFinite(design.widthMm) || !Number.isFinite(design.heightMm)) return null;
  if (!design.drive || (design.drive.mode !== "matrix" && design.drive.mode !== "addressable")) {
    return null;
  }
  for (const element of design.elements as BoardElement[]) {
    if (!element || typeof element.id !== "string") return null;
    if (!Number.isFinite(element.x) || !Number.isFinite(element.y)) return null;
  }
  design.widthMm = clamp(design.widthMm, 80, 460);
  design.heightMm = clamp(design.heightMm, 70, 460);
  if (!design.firmware) {
    design.firmware = {
      mcu: "ESP32-WROOM-32E",
      brightness: 8,
      wifi: "2.4GHz",
      displayMode: "custom",
    };
  }
  design.firmware.brightness = clamp(design.firmware.brightness ?? 8, 1, 16);
  design.motion = {
    speed: clamp(design.motion?.speed ?? 1, 0.2, 3),
    trains: design.motion?.trains,
  };
  if (!design.dataSource?.title) return null;
  normalizeDrive(design.drive);
  return design;
}

function normalizeDrive(drive: Drive) {
  if (drive.mode === "matrix") {
    drive.scanRows = clamp(drive.scanRows || 8, 4, 16);
    drive.columnDriver = "ICN2038";
    drive.rowDriver = "ICN2012";
    if (drive.ledPackage !== "3528-rgb") drive.ledPackage = "0805";
  } else if (drive.led !== "WS2812B") {
    drive.led = "SK6812";
  }
}

function clamp(n: number, min: number, max: number) {
  return Math.max(min, Math.min(max, n));
}
