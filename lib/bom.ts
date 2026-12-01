import type { Bom, BomLine, Design } from "./types";
import { isLed } from "./types";

const ESP_NOTE =
  "Espressif modules are stocked by authorized distributors including Digi-Key and Mouser. Confirm the SKU. Price is an estimate, not a quote.";
const CATALOG_NOTE =
  "Chipone drivers are commonly bought from catalog houses such as LCSC rather than a franchise line at Digi-Key. Treat provenance as catalog, and confirm the exact orderable.";
const COMMODITY_NOTE =
  "Buy a reel that names the manufacturer. Unmarked bags are how a part number quietly becomes a clone.";
const PASSIVE_NOTE =
  "Yageo, Samsung, and similar passives are widely available from authorized distributors. Any 1% part in this footprint will do. Estimate.";

function line(partial: Omit<BomLine, "lifecycle">): BomLine {
  return { ...partial, lifecycle: "active", unitPriceUsd: cents(partial.unitPriceUsd) };
}

function cents(n: number) {
  return Math.round(n * 100) / 100;
}

export function buildBom(design: Design): Bom {
  const leds = design.elements.filter(isLed);
  const ledCount = leds.length;
  const lines: BomLine[] = [
    line({
      designator: "U1",
      qty: 1,
      mpn: "ESP32-WROOM-32E-N8",
      manufacturer: "Espressif Systems",
      description: "Wi-Fi + Bluetooth module, 2.4 GHz, 8 MB flash",
      footprint: "ESP32-WROOM-32E",
      unitPriceUsd: 3.4,
      provenance: "authorized",
      distributorNote: ESP_NOTE,
    }),
    line({
      designator: "U2",
      qty: 1,
      mpn: "AP2112K-3.3TRG1",
      manufacturer: "Diodes Incorporated",
      description: "3.3 V LDO, 600 mA, for the module. LED rail stays on 5 V.",
      footprint: "SOT-23-5",
      unitPriceUsd: 0.18,
      provenance: "authorized",
      distributorNote: ESP_NOTE,
    }),
    line({
      designator: "J1",
      qty: 1,
      mpn: "USB4105-GF-A",
      manufacturer: "GCT",
      description: "USB-C receptacle, power and programming",
      footprint: "USB-C-16P",
      unitPriceUsd: 0.48,
      provenance: "authorized",
      distributorNote:
        "A name-brand USB-C receptacle. Confirm the footprint against the land pattern before you order. Estimate.",
    }),
    line({
      designator: "C1,C2",
      qty: 2,
      mpn: "CL21A106KOQNNNE",
      manufacturer: "Samsung Electro-Mechanics",
      description: "10 µF ceramic, LDO input and output",
      footprint: "0805",
      unitPriceUsd: 0.06,
      provenance: "authorized",
      distributorNote: PASSIVE_NOTE,
    }),
    line({
      designator: "C3",
      qty: 1,
      mpn: "CL05B104KO5NNNC",
      manufacturer: "Samsung Electro-Mechanics",
      description: "100 nF decoupling beside the module",
      footprint: "0402",
      unitPriceUsd: 0.02,
      provenance: "authorized",
      distributorNote: PASSIVE_NOTE,
    }),
    line({
      designator: "SW1",
      qty: 1,
      mpn: "B3F-1000",
      manufacturer: "Omron",
      description: "Tactile switch, reset or mode",
      footprint: "6mm tactile",
      unitPriceUsd: 0.16,
      provenance: "authorized",
      distributorNote: ESP_NOTE,
    }),
  ];

  const assumptions = [
    "Quantities are counted from this design, not from a finished schematic.",
    "Prices are rough catalog estimates for a prototype, in USD, and will be stale.",
    "Phosphor is not affiliated with Espressif, Chipone, Traintrackr, the TTC, or any other name on this list.",
  ];

  if (design.drive.mode === "matrix") {
    const rgb = design.drive.ledPackage === "3528-rgb";
    const channelsPerLed = rgb ? 3 : 1;
    const columns = Math.max(1, Math.ceil(ledCount / design.drive.scanRows));
    const channelColumns = columns * channelsPerLed;
    const drivers = Math.max(1, Math.ceil(channelColumns / 16));
    const rows = Math.max(1, Math.ceil(design.drive.scanRows / 8));
    lines.push(
      line({
        designator: range("D", ledCount),
        qty: ledCount,
        mpn: rgb ? "3528-RGB" : "0805-LED",
        manufacturer: rgb ? "Unspecified RGB 3528" : "Unspecified 0805 indicator",
        description: rgb
          ? "3528 RGB LED, common-cathode style, one per cell. Pick a binned reel."
          : "0805 indicator LED. Order one reel per colour on the board.",
        footprint: rgb ? "3528" : "0805",
        unitPriceUsd: rgb ? 0.07 : 0.035,
        provenance: "commodity",
        distributorNote: COMMODITY_NOTE,
      }),
      line({
        designator: range("U", drivers, 3),
        qty: drivers,
        mpn: "ICN2038",
        manufacturer: "Chipone",
        description: "16-channel constant-current LED sink driver, SSOP-24",
        footprint: "SSOP-24",
        unitPriceUsd: 0.38,
        provenance: "catalog",
        distributorNote: CATALOG_NOTE,
      }),
      line({
        designator: range("U", rows, 3 + drivers),
        qty: rows,
        mpn: "ICN2012",
        manufacturer: "Chipone",
        description: "8-channel row power switch for a scanned LED matrix",
        footprint: "SOP-16",
        unitPriceUsd: 0.32,
        provenance: "catalog",
        distributorNote: CATALOG_NOTE,
      }),
      line({
        designator: range("R", drivers),
        qty: drivers,
        mpn: "RC0603FR-071K2L",
        manufacturer: "Yageo",
        description:
          "1.2 kΩ Rext starting point. Chipone’s ICN2038 examples use about 1.23 kΩ for ~15 mA and 615 Ω for ~30 mA. Set this from the datasheet.",
        footprint: "0603",
        unitPriceUsd: 0.02,
        provenance: "authorized",
        distributorNote: PASSIVE_NOTE,
      }),
    );
    assumptions.push(
      `Matrix guess: ${design.drive.scanRows} scan rows, ${columns} columns${rgb ? " × 3 colour channels" : ""}, so ${drivers} × ICN2038 and ${rows} × ICN2012. This is a count, not a routed schematic.`,
      "Traintrackr’s current NYC board lists ICN2038/ICN2012. Their colour US map lists ICN2028/ICN2012. We specify ICN2038 because its 16-channel datasheet is public.",
    );
  } else {
    const led = design.drive.led;
    lines.push(
      line({
        designator: range("LED", ledCount),
        qty: ledCount,
        mpn: led === "WS2812B" ? "WS2812B" : "SK6812",
        manufacturer: led === "WS2812B" ? "Worldsemi" : "OPSCO / compatible SK6812",
        description:
          led === "WS2812B"
            ? "Addressable RGB LED, 5 V data-in/data-out"
            : "Addressable RGB LED, 5 V. Prefer a reel that names the maker.",
        footprint: "5050",
        unitPriceUsd: led === "WS2812B" ? 0.11 : 0.13,
        provenance: "commodity",
        distributorNote:
          "Addressable LEDs are widely cloned. WS2812B is a Worldsemi part. If the reel does not name a manufacturer, provenance is unknown.",
      }),
      line({
        designator: "R1",
        qty: 1,
        mpn: "RC0603FR-07330RL",
        manufacturer: "Yageo",
        description: "330 Ω series resistor on the LED data pin",
        footprint: "0603",
        unitPriceUsd: 0.02,
        provenance: "authorized",
        distributorNote: PASSIVE_NOTE,
      }),
      line({
        designator: "C4",
        qty: 1,
        mpn: "UWT1C102MNL1GS",
        manufacturer: "Nichicon",
        description: "1000 µF bulk capacitor across the 5 V LED rail",
        footprint: "Electrolytic 8×11.5",
        unitPriceUsd: 0.22,
        provenance: "authorized",
        distributorNote: ESP_NOTE,
      }),
    );
    assumptions.push(
      "Addressable chain: one data pin from the ESP32, a series resistor, and a bulk capacitor. Fine for this lamp count. A scanned matrix draws far less once you are in the hundreds of LEDs — that is how a 599-lamp NYC board can be specified at 500 mA.",
    );
  }

  const partsTotalUsd = cents(lines.reduce((sum, item) => sum + item.qty * item.unitPriceUsd, 0));
  const areaCm2 = (design.widthMm / 10) * (design.heightMm / 10);
  const fabEstimateUsd = Math.max(12, Math.round(8 + areaCm2 * 0.09));
  const draw = estimatedDraw(design, ledCount);
  return {
    demo: true,
    currency: "USD",
    lines,
    partsTotalUsd,
    fabEstimateUsd,
    estimatedDrawMa: draw.ma,
    supplyNote: draw.note,
    assumptions,
  };
}

function estimatedDraw(design: Design, ledCount: number) {
  if (design.drive.mode === "matrix") {
    const per = design.drive.ledPackage === "3528-rgb" ? 1 : 0.84;
    const ma = Math.round(ledCount * per + 80);
    return {
      ma,
      note: `About ${ma} mA average, scaled from Traintrackr’s published figures (NYC: 599 lamps, 500 mA at 5 V; colour US map: 1,024 RGB lamps, 1,000 mA at 5 V) plus the ESP32. Multiplexed lamps are not all on at once. Their FAQ asks for at least 5 V at 1 A when you bring your own charger.`,
    };
  }
  const ma = Math.round(ledCount * 0.3 * 18 + 120);
  const heavy = ma > 800;
  return {
    ma,
    note: heavy
      ? `About ${ma} mA if roughly 30% of the addressable lamps are lit. That is getting tight for a small phone charger. Traintrackr’s FAQ cites 5 V at 1 A as a floor for boards powered from USB.`
      : `About ${ma} mA with roughly 30% of the lamps lit, plus the module. A 5 V 1 A USB supply covers this estimate.`,
  };
}

function range(prefix: string, count: number, start = 1) {
  if (count <= 0) return `${prefix}${start}`;
  if (count === 1) return `${prefix}${start}`;
  return `${prefix}${start}-${prefix}${start + count - 1}`;
}

export function ledCount(design: Design) {
  return design.elements.filter(isLed).length;
}
