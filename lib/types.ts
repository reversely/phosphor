export type BoardKind = "transit" | "weather" | "dashboard" | "art";

export type Mask = "green" | "black";

export type TemplateId =
  | "ttc"
  | "nyc"
  | "chicago"
  | "vienna"
  | "generic-transit"
  | "us-weather"
  | "city-weather"
  | "dashboard"
  | "bird";

export type Drive =
  | {
      mode: "matrix";
      ledPackage: "0805" | "3528-rgb";
      columnDriver: "ICN2038";
      rowDriver: "ICN2012";
      /** Multiplex rows. ICN2012 supplies 8 row outputs. */
      scanRows: number;
    }
  | {
      mode: "addressable";
      led: "WS2812B" | "SK6812";
    };

export interface DataSource {
  id: string;
  title: string;
  kind: "gtfs-realtime" | "weather" | "clock" | "art" | "custom";
  endpoint: string;
  pollSeconds: number;
  ledRefreshHz: number;
  notes: string;
  simulated: boolean;
}

export interface FirmwareConfig {
  mcu: "ESP32-WROOM-32E";
  /** Traintrackr publishes a 1–16 brightness scale. We keep the same range. */
  brightness: number;
  wifi: "2.4GHz";
  displayMode: string;
}

export type LedRole =
  | "station"
  | "cell"
  | "sky"
  | "temp"
  | "rain"
  | "clock-hour"
  | "clock-minute"
  | "bar"
  | "notify";

export interface LedElement {
  id: string;
  type: "led";
  x: number;
  y: number;
  color: string;
  group?: string;
  label?: string;
  order?: number;
  role?: LedRole;
  a?: number;
  b?: number;
}

export interface LabelElement {
  id: string;
  type: "label";
  x: number;
  y: number;
  text: string;
  size?: number;
}

export interface PartElement {
  id: string;
  type: "mcu" | "usb" | "regulator";
  x: number;
  y: number;
}

export type BoardElement = LedElement | LabelElement | PartElement;

export interface TemplateArgs {
  city?: string;
  density?: number;
}

export interface Design {
  id: string;
  title: string;
  kind: BoardKind;
  template: TemplateId;
  templateArgs: TemplateArgs;
  tagline: string;
  story: string;
  sample: boolean;
  widthMm: number;
  heightMm: number;
  mask: Mask;
  drive: Drive;
  dataSource: DataSource;
  firmware: FirmwareConfig;
  elements: BoardElement[];
  motion: {
    speed: number;
    trains?: Record<string, number>;
  };
  weatherLayer?: "precip" | "temp" | "wind";
}

export interface BomLine {
  designator: string;
  qty: number;
  mpn: string;
  manufacturer: string;
  description: string;
  footprint: string;
  unitPriceUsd: number;
  provenance: "authorized" | "catalog" | "commodity";
  distributorNote: string;
  lifecycle: "active";
}

export interface Bom {
  demo: true;
  currency: "USD";
  lines: BomLine[];
  partsTotalUsd: number;
  fabEstimateUsd: number;
  estimatedDrawMa: number;
  supplyNote: string;
  assumptions: string[];
}

export function isLed(element: BoardElement): element is LedElement {
  return element.type === "led";
}
