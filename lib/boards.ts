import { sampleEven, type Pt } from "./geometry";
import type {
  Design,
  Drive,
  LabelElement,
  LedElement,
  PartElement,
  TemplateArgs,
  TemplateId,
} from "./types";

const MATRIX_DISCRETE: Drive = {
  mode: "matrix",
  ledPackage: "0805",
  columnDriver: "ICN2038",
  rowDriver: "ICN2012",
  scanRows: 8,
};

const MATRIX_RGB: Drive = {
  mode: "matrix",
  ledPackage: "3528-rgb",
  columnDriver: "ICN2038",
  rowDriver: "ICN2012",
  scanRows: 8,
};

const ADDRESSABLE: Drive = { mode: "addressable", led: "SK6812" };

function parts(y: number, compact = false): PartElement[] {
  if (compact) {
    return [
      { id: "usb", type: "usb", x: 28, y },
      { id: "regulator", type: "regulator", x: 58, y },
      { id: "mcu", type: "mcu", x: 96, y: y - 2 },
    ];
  }
  return [
    { id: "usb", type: "usb", x: 36, y },
    { id: "regulator", type: "regulator", x: 72, y },
    { id: "mcu", type: "mcu", x: 118, y: y - 4 },
  ];
}

function stations(
  path: Pt[],
  count: number,
  group: string,
  color: string,
  prefix: string,
): LedElement[] {
  return sampleEven(path, count).map((p, order) => ({
    id: `${prefix}-${order}`,
    type: "led" as const,
    x: p.x,
    y: p.y,
    color,
    group,
    order,
    role: "station" as const,
  }));
}

function label(id: string, x: number, y: number, text: string, size = 4.2): LabelElement {
  return { id, type: "label", x, y, text, size };
}

function baseTransit(partial: Omit<Design, "kind" | "drive" | "firmware" | "motion" | "sample"> & {
  drive?: Drive;
  trains: Record<string, number>;
}): Design {
  return {
    ...partial,
    kind: "transit",
    sample: true,
    drive: partial.drive ?? MATRIX_DISCRETE,
    firmware: {
      mcu: "ESP32-WROOM-32E",
      brightness: 10,
      wifi: "2.4GHz",
      displayMode: "along-line",
    },
    motion: { speed: 1, trains: partial.trains },
  };
}

/** Original schematic of TTC Lines 1, 2, and 4. Not the official map. */
export function createTtc(args: TemplateArgs = {}): Design {
  const density = args.density ?? 1;
  const line1: Pt[] = [
    { x: 78, y: 62 },
    { x: 74, y: 98 },
    { x: 70, y: 136 },
    { x: 68, y: 174 },
    { x: 72, y: 208 },
    { x: 90, y: 234 },
    { x: 112, y: 246 },
    { x: 136, y: 234 },
    { x: 152, y: 208 },
    { x: 156, y: 168 },
    { x: 158, y: 124 },
    { x: 156, y: 86 },
    { x: 154, y: 50 },
  ];
  const line2: Pt[] = [
    { x: 24, y: 176 },
    { x: 68, y: 176 },
    { x: 112, y: 174 },
    { x: 156, y: 170 },
    { x: 198, y: 168 },
  ];
  const line4: Pt[] = [
    { x: 156, y: 90 },
    { x: 178, y: 88 },
    { x: 200, y: 86 },
  ];
  return baseTransit({
    id: "ttc",
    title: "Toronto Lines",
    template: "ttc",
    templateArgs: { city: "Toronto", density },
    tagline: "TTC Lines 1, 2, and 4, as a station map.",
    story:
      "A schematic of the Toronto subway: the yellow U of Line 1, the green Bloor–Danforth line, and the short purple Sheppard line. Station lights stay on so the map reads. Brighter pulses walk the lines. This preview simulates trains — it does not call a live feed.",
    widthMm: 220,
    heightMm: 320,
    mask: "green",
    trains: { "1": 3, "2": 2, "4": 1 },
    dataSource: {
      id: "ttc-gtfs-rt",
      title: "TTC vehicle positions",
      kind: "gtfs-realtime",
      endpoint: "City of Toronto Open Data — TTC GTFS-realtime",
      pollSeconds: 60,
      ledRefreshHz: 10,
      simulated: true,
      notes:
        "A finished board would poll GTFS-realtime vehicle positions from the City of Toronto Open Data portal over 2.4 GHz Wi-Fi. Phosphor animates the preview locally because no feed key is configured. Traintrackr’s NYC board connects to their server every minute and refreshes LEDs every tenth of a second; those timings are the defaults here.",
    },
    elements: [
      label("title", 110, 28, "TORONTO", 8),
      label("l1", 52, 120, "LINE 1", 3.6),
      label("union", 112, 262, "UNION", 3.4),
      label("finch", 168, 46, "FINCH", 3.2),
      label("vaughan", 96, 58, "VAUGHAN", 3.2),
      label("kipling", 36, 164, "KIPLING", 3.2),
      label("kennedy", 176, 156, "KENNEDY", 3.2),
      label("donmills", 168, 76, "DON MILLS", 3.1),
      label("l2", 112, 190, "LINE 2", 3.4),
      ...stations(line1, Math.max(12, Math.round(22 * density)), "1", "#F5C518", "l1"),
      ...stations(line2, Math.max(8, Math.round(15 * density)), "2", "#00A651", "l2"),
      ...stations(line4, Math.max(4, Math.round(5 * density)), "4", "#C58BD0", "l4"),
      ...parts(298),
    ],
  });
}

export function createNyc(args: TemplateArgs = {}): Design {
  const density = args.density ?? 1;
  const red: Pt[] = [
    { x: 48, y: 48 },
    { x: 50, y: 110 },
    { x: 54, y: 180 },
    { x: 58, y: 240 },
  ];
  const green: Pt[] = [
    { x: 92, y: 56 },
    { x: 96, y: 120 },
    { x: 100, y: 190 },
    { x: 104, y: 250 },
  ];
  const blue: Pt[] = [
    { x: 150, y: 44 },
    { x: 146, y: 120 },
    { x: 140, y: 200 },
    { x: 134, y: 250 },
  ];
  const orange: Pt[] = [
    { x: 36, y: 150 },
    { x: 90, y: 146 },
    { x: 150, y: 140 },
    { x: 190, y: 134 },
  ];
  return baseTransit({
    id: "borough-lines",
    title: "Borough Lines",
    template: "nyc",
    templateArgs: { city: "New York", density },
    tagline: "An original four-line subway schematic.",
    story:
      "Not the Traintrackr NYC board and not the official subway map. Four coloured lines, station LEDs, trains that walk between them. Their production NYC board uses 599 discrete 0805 LEDs and only lights a station when a train is there, because there are more trains than lamps. This study is sparse on purpose so you can drag a station.",
    widthMm: 220,
    heightMm: 310,
    mask: "black",
    trains: { red: 2, green: 2, blue: 2, orange: 1 },
    dataSource: {
      id: "mta-gtfs-rt",
      title: "MTA subway feeds",
      kind: "gtfs-realtime",
      endpoint: "MTA GTFS-realtime",
      pollSeconds: 60,
      ledRefreshHz: 10,
      simulated: true,
      notes:
        "New York’s MTA publishes GTFS-realtime. This preview does not call it. Traintrackr’s product page says their NYC board uses live MTA data via their own server.",
    },
    elements: [
      label("title", 110, 26, "NEW YORK", 7.5),
      ...stations(red, Math.round(8 * density), "red", "#ee3a43", "red"),
      ...stations(green, Math.round(8 * density), "green", "#00a651", "grn"),
      ...stations(blue, Math.round(8 * density), "blue", "#2e6bff", "blu"),
      ...stations(orange, Math.round(7 * density), "orange", "#ff7a18", "org"),
      ...parts(286),
    ],
  });
}

export function createChicago(args: TemplateArgs = {}): Design {
  const density = args.density ?? 1;
  const loop: Pt[] = [
    { x: 86, y: 110 },
    { x: 140, y: 110 },
    { x: 140, y: 164 },
    { x: 86, y: 164 },
    { x: 86, y: 110 },
  ];
  const red: Pt[] = [
    { x: 112, y: 46 },
    { x: 112, y: 110 },
    { x: 112, y: 210 },
  ];
  const blue: Pt[] = [
    { x: 40, y: 200 },
    { x: 86, y: 150 },
    { x: 150, y: 90 },
    { x: 186, y: 60 },
  ];
  return baseTransit({
    id: "chicago-loop",
    title: "Loop Study",
    template: "chicago",
    templateArgs: { city: "Chicago", density },
    tagline: "A loop and two branches. Not the CTA map.",
    story:
      "A small study of a loop-shaped elevated railway. Drag the corners. Trains circulate the loop and run the branches.",
    widthMm: 220,
    heightMm: 280,
    mask: "green",
    trains: { loop: 2, red: 1, blue: 1 },
    dataSource: {
      id: "cta",
      title: "CTA train positions",
      kind: "gtfs-realtime",
      endpoint: "CTA GTFS-realtime",
      pollSeconds: 60,
      ledRefreshHz: 10,
      simulated: true,
      notes: "Placeholder for a CTA vehicle feed. The preview is simulated.",
    },
    elements: [
      label("title", 110, 28, "CHICAGO", 8),
      label("loop", 112, 140, "LOOP", 3.4),
      ...stations(loop, Math.round(16 * density), "loop", "#c47a3a", "lp"),
      ...stations(red, Math.round(8 * density), "red", "#e23b3b", "rd"),
      ...stations(blue, Math.round(8 * density), "blue", "#3a7bff", "bl"),
      ...parts(256),
    ],
  });
}

export function createVienna(args: TemplateArgs = {}): Design {
  const density = args.density ?? 1;
  const ring: Pt[] = [];
  for (let i = 0; i <= 12; i++) {
    const a = (Math.PI * 2 * i) / 12 - Math.PI / 2;
    ring.push({ x: 110 + Math.cos(a) * 62, y: 132 + Math.sin(a) * 62 });
  }
  const u1: Pt[] = [
    { x: 110, y: 48 },
    { x: 110, y: 132 },
    { x: 110, y: 214 },
  ];
  const u4: Pt[] = [
    { x: 36, y: 132 },
    { x: 110, y: 132 },
    { x: 184, y: 132 },
  ];
  return baseTransit({
    id: "ring-lines",
    title: "Ring Lines",
    template: "vienna",
    templateArgs: { city: "Vienna", density },
    tagline: "A ring and two diameters. Not a Wiener Linien map.",
    story:
      "An original ring schematic in the colours of a European metro, made because a reference photo showed a Vienna board. Traintrackr’s current product index does not list a Vienna map. This one is ours.",
    widthMm: 220,
    heightMm: 280,
    mask: "black",
    trains: { ring: 2, u1: 1, u4: 1 },
    dataSource: {
      id: "wiener-linien",
      title: "Wiener Linien open data",
      kind: "gtfs-realtime",
      endpoint: "Wiener Linien open data",
      pollSeconds: 60,
      ledRefreshHz: 10,
      simulated: true,
      notes: "Point firmware at whatever arrival feed you trust. This preview does not call one.",
    },
    elements: [
      label("title", 110, 26, "WIEN", 8),
      ...stations(ring, Math.round(14 * density), "ring", "#f0d15a", "rg"),
      ...stations(u1, Math.round(7 * density), "u1", "#e23b3b", "u1"),
      ...stations(u4, Math.round(7 * density), "u4", "#3dba6c", "u4"),
      ...parts(256),
    ],
  });
}

export function createGenericTransit(args: TemplateArgs = {}): Design {
  const city = args.city?.trim() || "Your city";
  const density = args.density ?? 1;
  const width = 220;
  const wave = (y: number, amp: number, phase: number): Pt[] =>
    Array.from({ length: 8 }, (_, i) => ({
      x: 28 + (i / 7) * (width - 56),
      y: y + Math.sin(i * 0.85 + phase) * amp,
    }));
  const slug = city.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "") || "city";
  return baseTransit({
    id: `${slug}-lines`,
    title: `${city} Lines`,
    template: "generic-transit",
    templateArgs: { city, density },
    tagline: `A starting schematic for ${city}. Drag the stations into the city you know.`,
    story: `Phosphor does not ship a traced map of ${city}. These three lines are a scaffold: move the lamps until the shape feels right, then export the placement for your agent.`,
    widthMm: width,
    heightMm: 280,
    mask: "green",
    trains: { a: 2, b: 1, c: 1 },
    dataSource: {
      id: `${slug}-feed`,
      title: `${city} transit feed`,
      kind: "gtfs-realtime",
      endpoint: `${city} GTFS-realtime (you choose the feed)`,
      pollSeconds: 60,
      ledRefreshHz: 10,
      simulated: true,
      notes: "Replace the endpoint in the firmware stub with the agency’s vehicle-positions feed.",
    },
    elements: [
      label("title", 110, 28, city.toUpperCase().slice(0, 16), 7),
      ...stations(wave(90, 16, 0.2), Math.round(9 * density), "a", "#F5C518", "a"),
      ...stations(wave(140, 22, 1.4), Math.round(9 * density), "b", "#00A651", "b"),
      ...stations(wave(190, 14, 2.2), Math.round(8 * density), "c", "#7aa2ff", "c"),
      ...parts(254),
    ],
  });
}

const US_DOTS: Array<[number, number]> = [
  [0.06, 0.22], [0.1, 0.34], [0.08, 0.5], [0.1, 0.66], [0.14, 0.78],
  [0.18, 0.28], [0.2, 0.44], [0.18, 0.6], [0.22, 0.74],
  [0.28, 0.24], [0.3, 0.4], [0.28, 0.56], [0.32, 0.7], [0.36, 0.8],
  [0.38, 0.3], [0.42, 0.42], [0.4, 0.56], [0.44, 0.68], [0.48, 0.78],
  [0.5, 0.32], [0.54, 0.44], [0.52, 0.58], [0.56, 0.7], [0.58, 0.82],
  [0.62, 0.28], [0.66, 0.4], [0.64, 0.54], [0.68, 0.66], [0.7, 0.78],
  [0.74, 0.26], [0.78, 0.36], [0.76, 0.5], [0.8, 0.62], [0.84, 0.74],
  [0.86, 0.3], [0.9, 0.38], [0.88, 0.5], [0.92, 0.42], [0.95, 0.34],
  [0.78, 0.86], [0.82, 0.94],
  [0.16, 0.18], [0.46, 0.22], [0.6, 0.18],
];

export function createUsWeather(args: TemplateArgs = {}): Design {
  const density = args.density ?? 1;
  const left = 22;
  const top = 36;
  const w = 256;
  const h = 118;
  const dots = density > 1.15 ? US_DOTS : US_DOTS.filter((_, i) => i % 5 !== 4);
  const leds: LedElement[] = dots.map(([nx, ny], i) => ({
    id: `us-${i}`,
    type: "led",
    x: Math.round((left + nx * w) * 10) / 10,
    y: Math.round((top + ny * h) * 10) / 10,
    color: "#9bd4ff",
    role: "cell",
    group: "us",
    order: i,
  }));
  return {
    id: "us-weather",
    title: "States of Rain",
    kind: "weather",
    template: "us-weather",
    templateArgs: { density },
    tagline: "A coarse United States, one lamp per patch of weather.",
    story:
      "Traintrackr’s colour US Map Trackr uses 1,024 RGB 3528 LEDs on a 400 × 260 mm board. This is a draggable study of that idea: a few dozen cells, same colour story for rain, a temperature wash, and a wind layer. It is not their map.",
    sample: true,
    widthMm: 300,
    heightMm: 200,
    mask: "green",
    drive: MATRIX_RGB,
    weatherLayer: "precip",
    dataSource: {
      id: "us-weather",
      title: "Continental weather layers",
      kind: "weather",
      endpoint: "Open-Meteo or a radar tile service you choose",
      pollSeconds: 60,
      ledRefreshHz: 1,
      simulated: true,
      notes:
        "Traintrackr’s FAQ says environmental data comes from the Met Office, Weatherbit, and OpenWeatherMap, processed on their servers. Their US map product page says the LEDs update every 15 minutes and the board still connects every minute. This preview invents a moving rain field so the motion is visible.",
    },
    firmware: {
      mcu: "ESP32-WROOM-32E",
      brightness: 8,
      wifi: "2.4GHz",
      displayMode: "weather-layer",
    },
    motion: { speed: 1 },
    elements: [
      label("title", 150, 22, "UNITED STATES", 6.5),
      label("hint", 150, 176, "PRECIP · TEMP · WIND", 3.2),
      ...leds,
      ...parts(184, true),
    ],
  };
}

export function createCityWeather(args: TemplateArgs = {}): Design {
  const city = args.city?.trim() || "Toronto";
  const slug = city.toLowerCase().replace(/[^a-z0-9]+/g, "-") || "city";
  const sky: LedElement[] = Array.from({ length: 12 }, (_, i) => {
    const a = (Math.PI * 2 * i) / 12 - Math.PI / 2;
    return {
      id: `sky-${i}`,
      type: "led" as const,
      x: Math.round((78 + Math.cos(a) * 28) * 10) / 10,
      y: Math.round((96 + Math.sin(a) * 28) * 10) / 10,
      color: "#ffd27a",
      role: "sky" as const,
      a: i,
      group: "sky",
    };
  });
  const temp: LedElement[] = Array.from({ length: 8 }, (_, i) => ({
    id: `temp-${i}`,
    type: "led" as const,
    x: 148,
    y: 64 + i * 12,
    color: "#ff8a3d",
    role: "temp" as const,
    b: 7 - i,
    group: "temp",
  }));
  const rain: LedElement[] = Array.from({ length: 6 }, (_, i) => ({
    id: `rain-${i}`,
    type: "led" as const,
    x: 36,
    y: 70 + i * 14,
    color: "#9fd7ff",
    role: "rain" as const,
    a: i,
    group: "rain",
  }));
  return {
    id: `${slug}-weather`,
    title: `${city} Weather`,
    kind: "weather",
    template: "city-weather",
    templateArgs: { city },
    tagline: `A window for ${city}: sun, rain, and a temperature bar.`,
    story:
      "A small addressable board for one city. The ring shifts from sun to cloud, the left column is rain, the right bar is temperature. SK6812s are used because each lamp has to change colour. A scanned RGB matrix, which is what Traintrackr uses on the big maps, is the better choice once you pass a few hundred lamps.",
    sample: true,
    widthMm: 180,
    heightMm: 230,
    mask: "black",
    drive: ADDRESSABLE,
    weatherLayer: "precip",
    dataSource: {
      id: `${slug}-wx`,
      title: `${city} current conditions`,
      kind: "weather",
      endpoint: "https://api.open-meteo.com/v1/forecast",
      pollSeconds: 300,
      ledRefreshHz: 2,
      simulated: true,
      notes:
        "Open-Meteo is a public forecast API with no key, a reasonable DIY source. Traintrackr names the Met Office, Weatherbit, and OpenWeatherMap for their own boards. This preview does not fetch either.",
    },
    firmware: {
      mcu: "ESP32-WROOM-32E",
      brightness: 8,
      wifi: "2.4GHz",
      displayMode: "city-weather",
    },
    motion: { speed: 1 },
    elements: [
      label("title", 90, 24, city.toUpperCase().slice(0, 14), 6.2),
      label("rain", 36, 58, "RAIN", 3),
      label("temp", 148, 52, "TEMP", 3),
      ...sky,
      ...temp,
      ...rain,
      { id: "usb", type: "usb", x: 28, y: 204 },
      { id: "regulator", type: "regulator", x: 62, y: 204 },
      { id: "mcu", type: "mcu", x: 108, y: 200 },
    ],
  };
}

export function createDashboard(args: TemplateArgs = {}): Design {
  const who = args.city?.trim();
  const hours: LedElement[] = Array.from({ length: 12 }, (_, i) => {
    const a = (Math.PI * 2 * i) / 12 - Math.PI / 2;
    return {
      id: `h-${i}`,
      type: "led" as const,
      x: Math.round((78 + Math.cos(a) * 36) * 10) / 10,
      y: Math.round((96 + Math.sin(a) * 36) * 10) / 10,
      color: "#e4b56a",
      role: "clock-hour" as const,
      a: i,
      group: "hour",
    };
  });
  const minutes: LedElement[] = Array.from({ length: 12 }, (_, i) => {
    const a = (Math.PI * 2 * i) / 12 - Math.PI / 2;
    return {
      id: `m-${i}`,
      type: "led" as const,
      x: Math.round((78 + Math.cos(a) * 20) * 10) / 10,
      y: Math.round((96 + Math.sin(a) * 20) * 10) / 10,
      color: "#f7f1e4",
      role: "clock-minute" as const,
      a: i,
      group: "minute",
    };
  });
  const bars = [0, 1, 2].flatMap((bar) =>
    Array.from({ length: 6 }, (_, step) => ({
      id: `bar-${bar}-${step}`,
      type: "led" as const,
      x: 148 + bar * 14,
      y: 132 - step * 12,
      color: "#e4b56a",
      role: "bar" as const,
      a: bar,
      b: step,
      group: `bar-${bar}`,
    })),
  );
  return {
    id: who ? `desk-${who.toLowerCase().replace(/[^a-z0-9]+/g, "-")}` : "desk-hours",
    title: who ? `${who}'s Desk` : "Desk Hours",
    kind: "dashboard",
    template: "dashboard",
    templateArgs: { city: who },
    tagline: "A clock, three quiet bars, and one notification lamp.",
    story:
      "Traintrackr’s Timetrackr is a different object: 95 white 0805 LEDs, an RP2040, an HT16K33, no Wi-Fi, time and temperature only. This board is the networked cousin — ESP32, addressable lamps — so a notification can arrive. The clock uses the browser’s time. Nothing is fetched.",
    sample: true,
    widthMm: 200,
    heightMm: 250,
    mask: "black",
    drive: ADDRESSABLE,
    dataSource: {
      id: "desk",
      title: "Clock and a placeholder inbox",
      kind: "clock",
      endpoint: "On-device clock; notifications are a stub",
      pollSeconds: 30,
      ledRefreshHz: 10,
      simulated: true,
      notes:
        "Time can run offline, the way Timetrackr does. Bars and the notification lamp are waiting for whatever API you name in the firmware stub.",
    },
    firmware: {
      mcu: "ESP32-WROOM-32E",
      brightness: 6,
      wifi: "2.4GHz",
      displayMode: "desk",
    },
    motion: { speed: 1 },
    elements: [
      label("title", 78, 28, who ? who.toUpperCase().slice(0, 12) : "DESK", 7),
      label("week", 162, 52, "WEEK", 3),
      label("mail", 162, 148, "NOTES", 3),
      ...hours,
      ...minutes,
      ...bars,
      {
        id: "notify",
        type: "led",
        x: 78,
        y: 158,
        color: "#e07a62",
        role: "notify",
        group: "notify",
      },
      { id: "usb", type: "usb", x: 28, y: 224 },
      { id: "regulator", type: "regulator", x: 60, y: 224 },
      { id: "mcu", type: "mcu", x: 108, y: 220 },
    ],
  };
}

export function createBird(args: TemplateArgs = {}): Design {
  const cols = 10;
  const rows = 5;
  const leds: LedElement[] = [];
  for (let row = 0; row < rows; row++) {
    for (let col = 0; col < cols; col++) {
      leds.push({
        id: `sky-${col}-${row}`,
        type: "led",
        x: 30 + col * 20,
        y: 36 + row * 16,
        color: "#16343a",
        role: "sky",
        a: col,
        b: row,
        group: "sky",
      });
    }
  }
  return {
    id: "night-crossing",
    title: args.city ? `${args.city} Crossing` : "Night Crossing",
    kind: "art",
    template: "bird",
    templateArgs: args,
    tagline: "A bird, made of whichever lamps it is passing.",
    story:
      "The lamps are soldered down. The bird is just a pattern of which ones are lit, walking across a 10 by 5 field. SK6812s, because the body, the wing, and the trail are different colours. Fifty lamps stay comfortable on a 5V USB supply if you don’t turn them all white.",
    sample: true,
    widthMm: 250,
    heightMm: 160,
    mask: "black",
    drive: ADDRESSABLE,
    dataSource: {
      id: "bird",
      title: "No external feed",
      kind: "art",
      endpoint: "Generated on the board",
      pollSeconds: 0,
      ledRefreshHz: 30,
      simulated: true,
      notes:
        "This one does not need Wi-Fi for the animation. The ESP32 is still on the board so you can later tie the flight to a feed — sunrise, a build passing, a train leaving.",
    },
    firmware: {
      mcu: "ESP32-WROOM-32E",
      brightness: 8,
      wifi: "2.4GHz",
      displayMode: "sprite",
    },
    motion: { speed: 1 },
    elements: [
      label("title", 125, 18, "NIGHT CROSSING", 5.5),
      ...leds,
      { id: "usb", type: "usb", x: 24, y: 140 },
      { id: "regulator", type: "regulator", x: 52, y: 140 },
      { id: "mcu", type: "mcu", x: 92, y: 136 },
    ],
  };
}

export function createByTemplate(template: TemplateId, args: TemplateArgs = {}): Design {
  switch (template) {
    case "ttc":
      return createTtc(args);
    case "nyc":
      return createNyc(args);
    case "chicago":
      return createChicago(args);
    case "vienna":
      return createVienna(args);
    case "generic-transit":
      return createGenericTransit(args);
    case "us-weather":
      return createUsWeather(args);
    case "city-weather":
      return createCityWeather(args);
    case "dashboard":
      return createDashboard(args);
    case "bird":
      return createBird(args);
  }
}

export const samples: Design[] = [
  createTtc(),
  createUsWeather(),
  createCityWeather({ city: "Toronto" }),
  createDashboard(),
  createBird(),
  createNyc(),
  createChicago(),
  createVienna(),
];

export function getSample(id: string): Design | undefined {
  return samples.find((design) => design.id === id);
}

export const TTC = samples[0];
