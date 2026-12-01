import { buildBom, ledCount } from "./bom";
import type { Design } from "./types";
import { isLed } from "./types";

export function designFilename(design: Design, ext: string) {
  const slug = design.id.replace(/[^a-z0-9-]+/gi, "-").toLowerCase();
  return `phosphor-${slug}.${ext}`;
}

export function bomCsv(design: Design) {
  const bom = buildBom(design);
  const header = [
    "Designator",
    "Comment",
    "Footprint",
    "Quantity",
    "Manufacturer",
    "MPN",
    "Estimated Unit USD",
    "Provenance",
    "Distributor note",
  ];
  const rows = bom.lines.map((line) =>
    [
      line.designator,
      line.description,
      line.footprint,
      String(line.qty),
      line.manufacturer,
      line.mpn,
      line.unitPriceUsd.toFixed(2),
      line.provenance,
      line.distributorNote,
    ]
      .map(csv)
      .join(","),
  );
  return [
    header.join(","),
    ...rows,
    "",
    csv(`# Phosphor demo BOM for ${design.title}. Estimates, not a quote. Fab estimate separately: $${bom.fabEstimateUsd}.`),
  ].join("\n");
}

export function designSpec(design: Design) {
  const bom = buildBom(design);
  const placement = design.elements.filter(isLed).map((led) => ({
    id: led.id,
    x_mm: led.x,
    y_mm: led.y,
    color: led.color,
    group: led.group ?? null,
    order: led.order ?? null,
    role: led.role ?? null,
    a: led.a ?? null,
    b: led.b ?? null,
  }));
  return {
    phosphor: "0.1",
    demo: true,
    note: "Placement is millimetres from the top-left of the board outline. This is not a Gerber, a centroid file, or a netlist.",
    design,
    bom,
    placement,
    firmware: {
      mcu: design.firmware.mcu,
      brightness: design.firmware.brightness,
      wifi: design.firmware.wifi,
      displayMode: design.firmware.displayMode,
      ledCount: ledCount(design),
      drive: design.drive,
      dataSource: design.dataSource,
    },
    gerbers: null,
  };
}

export function firmwareStub(design: Design) {
  const n = ledCount(design);
  const drive = design.drive.mode;
  const poll = Math.max(0, design.dataSource.pollSeconds);
  return `// Phosphor firmware stub
// ${design.title}
//
// This is a starting point for an agent or the Arduino IDE.
// It is not a tested flashing image, and it will not light this board
// until the pin map and the feed parser are filled in.
//
// Drive: ${drive === "matrix" ? "scanned matrix, ICN2038 columns + ICN2012 rows" : `${design.drive.mode === "addressable" ? design.drive.led : "addressable"} chain`}
// LEDs: ${n}
// Data: ${design.dataSource.title}
// Poll: ${poll === 0 ? "none — animation is on-device" : `every ${poll}s`}
// LED refresh target: ${design.dataSource.ledRefreshHz} Hz
// Wi-Fi: 2.4 GHz only (ESP32-WROOM-32E). 5 GHz networks will not connect.
// Brightness: ${design.firmware.brightness} of 16

#include <WiFi.h>
${drive === "addressable" ? "// #include <FastLED.h>   // uncomment when you add the library" : "// Shift registers: SIN / CLK / LE / OE to the ICN2038 chain."}

static const char *WIFI_SSID = "YOUR_2_4_GHZ_SSID";
static const char *WIFI_PASS = "YOUR_PASSWORD";
static const char *DATA_URL = "${escapeCpp(design.dataSource.endpoint)}";
static const uint32_t POLL_MS = ${poll * 1000}UL;
static const int LED_COUNT = ${n};
static const int BRIGHTNESS = ${design.firmware.brightness}; // 1..16
static const char *DISPLAY_MODE = "${escapeCpp(design.firmware.displayMode)}";

// Index LEDs in the same order as placement[] in the design JSON.
// x_mm / y_mm are millimetres from the top-left of the outline.

void setup() {
  Serial.begin(115200);
  WiFi.mode(WIFI_STA);
  WiFi.begin(WIFI_SSID, WIFI_PASS);
  // Wait for 2.4 GHz association, then poll DATA_URL.
  // Map the payload onto LED_COUNT lamps and push a frame.
}

void loop() {
  // 1. If POLL_MS has elapsed, HTTP GET the feed (skip when POLL_MS is 0).
  // 2. For a transit board, light stations near each vehicle.
  //    NYC-style production boards often light the station only, because
  //    there are more trains in service than lamps.
  // 3. Refresh at the target rate. Brightness is BRIGHTNESS / 16.
  delay(10);
}
`;
}

export function gerberNote(design: Design) {
  return `Phosphor did not generate Gerbers for "${design.title}".

This studio is a stylised layout, not a PCB editor. There is no copper pour,
no netlist, and no drill file. The design JSON next to this note has
millimetre placement for every lamp, the microcontroller, the USB-C
receptacle, and the regulator. An agent can use that placement to start a
real board in KiCad or an EDA API.

Board outline: ${design.widthMm} × ${design.heightMm} mm, 1.6 mm FR-4 suggested.
Mask: ${design.mask}.
Drive: ${design.drive.mode}.
`;
}

export function artworkSvg(design: Design) {
  const leds = design.elements.filter(isLed);
  const lamps = leds
    .map(
      (led) =>
        `<circle cx="${led.x}" cy="${led.y}" r="1.6" fill="${led.color}" />`,
    )
    .join("");
  return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${design.widthMm} ${design.heightMm}" width="${design.widthMm}mm" height="${design.heightMm}mm">
  <rect width="100%" height="100%" rx="4" fill="${design.mask === "black" ? "#141210" : "#0c4e32"}"/>
  <text x="${design.widthMm / 2}" y="16" text-anchor="middle" fill="#f3ecdf" font-size="6" font-family="sans-serif">${escapeXml(design.title)}</text>
  ${lamps}
</svg>
`;
}

function csv(value: string) {
  if (/[",\n]/.test(value)) return `"${value.replace(/"/g, '""')}"`;
  return value;
}

function escapeCpp(value: string) {
  return value.replace(/\\/g, "\\\\").replace(/"/g, '\\"');
}

function escapeXml(value: string) {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}
