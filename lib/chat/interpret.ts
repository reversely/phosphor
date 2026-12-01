import { createByTemplate } from "../boards";
import { clamp, round } from "../geometry";
import type { Design, LedElement, Mask, TemplateId } from "../types";
import { isLed } from "../types";

export interface Interpretation {
  reply: string;
  design: Design | null;
}

const COLORS: Record<string, string> = {
  red: "#ee3a43",
  green: "#00a651",
  blue: "#3a7bff",
  orange: "#ff7a18",
  yellow: "#f5c518",
  gold: "#e4b56a",
  purple: "#c58bd0",
  pink: "#ff8ac4",
  white: "#f7f4ee",
  teal: "#3dbaa0",
};

export function interpret(message: string, current: Design | null): Interpretation {
  const text = message.trim();
  const lower = text.toLowerCase();
  if (!text) {
    return {
      reply: "Tell me the board you want. The Toronto subway is a good place to start.",
      design: null,
    };
  }

  const editOnly = /^(make (it|the|this)|turn (it|the)|switch|move|nudge|change the|set the|add a label|rename|call (it|this)|use |bigger|smaller|more |fewer|less |slower|faster|brighter|dimmer|darker)/i.test(
    text,
  );

  let design = current ? structuredClone(current) : null;
  const notes: string[] = [];

  if (!editOnly) {
    const created = createFrom(lower, text);
    if (created) {
      design = created;
      notes.push("new");
    }
  }

  if (!design) {
    return {
      reply:
        "I can lay down a Toronto subway, another city’s lines, a weather board, a desk clock, or a bird. Which of those should go on the bench?",
      design: null,
    };
  }

  applyModifiers(design, lower, text, notes);

  if (notes.length === 0) {
    return {
      reply: help(design),
      design: null,
    };
  }

  return { reply: narrate(design, notes), design };
}

function createFrom(lower: string, raw: string): Design | null {
  const weather = /weather|forecast|rain|temperature|snow|wind/.test(lower);
  const art = /bird|heron|swallow|flying|night crossing|artwork/.test(lower);
  const desk = /dashboard|clock|calendar|notification|desk|inbox/.test(lower);
  const transit = /subway|metro|underground|transit|ttc|\btrain|u-bahn|tube|stations|line map/.test(lower);

  if (art && !transit && !weather) return createByTemplate("bird");
  if (desk && !transit && !weather) {
    const who = nameAfter(raw, /for\s+([A-Z][a-z]+)/);
    return createByTemplate("dashboard", { city: who });
  }
  if (weather && !transit) {
    if (/\bunited states\b|\bus map\b|\bacross the (country|states)\b|\bamerica\b/.test(lower)) {
      return createByTemplate("us-weather");
    }
    const named = cityIn(lower);
    const city = named ?? "Toronto";
    const board = createByTemplate("city-weather", { city });
    if (!named && /\bmy city\b/.test(lower)) {
      board.tagline = "Toronto stands in until you name a city. The preview invents the weather.";
      board.story =
        "You asked for your city and didn’t name one, so the bench is Toronto. Say “weather board for Lisbon” to retarget it. The lamps are a local animation, not a live forecast.";
    }
    return board;
  }
  if (transit || cityIn(lower)) {
    const city = cityIn(lower);
    if (!city && !transit) return null;
    return transitFor(city ?? "Toronto");
  }
  if (/something (alive|glowing)|surprise me|start over/.test(lower)) {
    return createByTemplate("ttc");
  }
  return null;
}

function transitFor(city: string): Design {
  const key = city.toLowerCase();
  const map: Record<string, TemplateId> = {
    toronto: "ttc",
    "new york": "nyc",
    chicago: "chicago",
    vienna: "vienna",
  };
  const template = map[key] ?? "generic-transit";
  return createByTemplate(template, { city });
}

function cityIn(lower: string): string | null {
  const table: Array<[RegExp, string]> = [
    [/\btoronto\b|\bttc\b/, "Toronto"],
    [/\bnew york\b|\bnyc\b|\bmta\b|\bmanhattan\b/, "New York"],
    [/\bchicago\b|\bcta\b/, "Chicago"],
    [/\bvienna\b|\bwien\b|\bwiener\b/, "Vienna"],
    [/\bboston\b|\bmbta\b/, "Boston"],
    [/\blondon\b|\btfl\b|\bunderground\b/, "London"],
    [/\bparis\b|\bm[eé]tro\b/, "Paris"],
    [/\bseattle\b/, "Seattle"],
    [/\blisbon\b|\blisboa\b/, "Lisbon"],
    [/\bberlin\b/, "Berlin"],
    [/\bmexico city\b|\bcdmx\b/, "Mexico City"],
    [/\bmontreal\b|\bmontr[eé]al\b/, "Montreal"],
    [/\bvancouver\b/, "Vancouver"],
    [/\bsan francisco\b|\bbart\b/, "San Francisco"],
    [/\bwashington\b|\bd\.?c\.?\b|\bwmata\b/, "Washington"],
    [/\btokyo\b/, "Tokyo"],
  ];
  for (const [pattern, name] of table) {
    if (pattern.test(lower)) return name;
  }
  const named = lower.match(/\b(?:in|for|of)\s+([a-z][a-z .'-]{2,24})/);
  if (!named) return null;
  const guess = named[1].replace(/\b(the|a|my|city|subway|metro|weather|board|map)\b/g, "").trim();
  if (!guess || /^(me|us|it|this|that)$/.test(guess)) return null;
  return guess.replace(/\b\w/g, (c) => c.toUpperCase());
}

function applyModifiers(design: Design, lower: string, raw: string, notes: string[]) {
  if (/black (soldermask|board|pcb)|mask black|make (it|the board) black/.test(lower)) {
    design.mask = "black";
    notes.push("mask");
  }
  if (/green (soldermask|board|pcb)|mask green|make (it|the board) green/.test(lower)) {
    design.mask = "green";
    notes.push("mask");
  }

  if (/addressable|ws2812|sk6812|neopixel/.test(lower)) {
    const led = /ws2812/.test(lower) ? "WS2812B" : "SK6812";
    design.drive = { mode: "addressable", led };
    notes.push("drive");
  } else if (/matrix|driver|icn2038|0805|discrete|traintrackr style/.test(lower)) {
    const rgb = design.kind === "weather" && design.template === "us-weather";
    design.drive = {
      mode: "matrix",
      ledPackage: rgb ? "3528-rgb" : "0805",
      columnDriver: "ICN2038",
      rowDriver: "ICN2012",
      scanRows: 8,
    };
    notes.push("drive");
  }

  if (/more (station|led|lamp|light)/.test(lower) || /denser/.test(lower)) {
    noteDensity(design, (design.templateArgs.density ?? 1) * 1.35, notes);
  }
  if (/fewer|less (station|led|lamp)|sparser/.test(lower)) {
    noteDensity(design, Math.max(0.55, (design.templateArgs.density ?? 1) * 0.75), notes);
  }

  if (/\bbigger\b|\blarger\b/.test(lower)) {
    scale(design, 1.12);
    notes.push("scale");
  }
  if (/\bsmaller\b/.test(lower)) {
    scale(design, 0.9);
    notes.push("scale");
  }

  if (/slower|calm/.test(lower)) {
    design.motion.speed = round(Math.max(0.25, design.motion.speed * 0.7));
    notes.push("speed");
  }
  if (/faster|quicker/.test(lower)) {
    design.motion.speed = round(Math.min(3, design.motion.speed * 1.35));
    notes.push("speed");
  }

  if (/brighter/.test(lower)) {
    design.firmware.brightness = Math.min(16, design.firmware.brightness + 2);
    notes.push("brightness");
  }
  if (/dimmer|darker/.test(lower) && !/soldermask|board/.test(lower)) {
    design.firmware.brightness = Math.max(1, design.firmware.brightness - 2);
    notes.push("brightness");
  }

  const called = raw.match(/(?:rename (?:it |the board )?to|call (?:it|this)|title it)\s+["“]?([^"”\n]+)["”]?/i);
  if (called) {
    design.title = called[1].trim().slice(0, 42);
    notes.push("title");
  }

  const added = raw.match(/add (?:a )?label\s+["“]?([^"”\n]+)["”]?/i);
  if (added) {
    const text = added[1].trim().slice(0, 28);
    design.elements.push({
      id: `label-${design.elements.length + 1}`,
      type: "label",
      x: design.widthMm / 2,
      y: 36,
      text: text.toUpperCase(),
      size: 4,
    });
    notes.push("label");
  }

  if (design.kind === "weather") {
    if (/wind/.test(lower)) {
      design.weatherLayer = "wind";
      notes.push("layer");
    } else if (/temp/.test(lower)) {
      design.weatherLayer = "temp";
      notes.push("layer");
    } else if (/rain|precip|snow/.test(lower)) {
      design.weatherLayer = "precip";
      notes.push("layer");
    }
  }

  movePart(design, lower, notes);
  recolor(design, lower, notes);
}

function noteDensity(design: Design, density: number, notes: string[]) {
  const before = design.elements.map((el) => el.id).join("|");
  const next = createByTemplate(design.template, { ...design.templateArgs, density });
  const after = next.elements.map((el) => el.id).join("|");
  if (before === after) {
    notes.push("density-same");
    return;
  }
  design.elements = next.elements;
  design.templateArgs = next.templateArgs;
  design.widthMm = next.widthMm;
  design.heightMm = next.heightMm;
  notes.push("density");
}

function scale(design: Design, factor: number) {
  design.widthMm = round(clamp(design.widthMm * factor, 120, 420));
  design.heightMm = round(clamp(design.heightMm * factor, 100, 420));
  for (const el of design.elements) {
    el.x = round(clamp(el.x * factor, 8, design.widthMm - 8));
    el.y = round(clamp(el.y * factor, 8, design.heightMm - 8));
  }
}

function movePart(design: Design, lower: string, notes: string[]) {
  const which = /esp32|microcontroller|mcu/.test(lower)
    ? "mcu"
    : /usb/.test(lower)
      ? "usb"
      : /regulator|ldo/.test(lower)
        ? "regulator"
        : null;
  if (!which) return;
  const part = design.elements.find((el) => el.type === which);
  if (!part) return;
  const step = 14;
  if (/left/.test(lower)) part.x = round(clamp(part.x - step, 12, design.widthMm - 12));
  if (/right/.test(lower)) part.x = round(clamp(part.x + step, 12, design.widthMm - 12));
  if (/\bup\b|higher|top/.test(lower)) part.y = round(clamp(part.y - step, 12, design.heightMm - 12));
  if (/down|lower|bottom/.test(lower)) part.y = round(clamp(part.y + step, 12, design.heightMm - 12));
  notes.push("move");
}

function recolor(design: Design, lower: string, notes: string[]) {
  const match = lower.match(/line\s+([a-z0-9]+)\s+(red|green|blue|orange|yellow|gold|purple|pink|white|teal)/);
  if (!match) return;
  const color = COLORS[match[2]];
  const group = match[1];
  let hit = false;
  for (const el of design.elements) {
    if (isLed(el) && (el.group === group || el.group?.endsWith(group))) {
      (el as LedElement).color = color;
      hit = true;
    }
  }
  if (hit) notes.push("color");
}

function narrate(design: Design, notes: string[]): string {
  if (notes.includes("new")) {
    return intro(design);
  }
  const bits: string[] = [];
  if (notes.includes("mask")) bits.push(design.mask === "black" ? "Black soldermask." : "Green soldermask.");
  if (notes.includes("drive")) {
    bits.push(
      design.drive.mode === "addressable"
        ? `Switched the lamps to ${design.drive.led}s on one data wire. Sensible while the count stays modest.`
        : "Switched to a scanned matrix: 0805 or 3528 lamps, ICN2038 column drivers, ICN2012 row switch. That is the family Traintrackr’s current boards list, and it is how a few hundred lamps stay near 5 V / 1 A.",
    );
  }
  if (notes.includes("density")) {
    bits.push("Rebuilt the schematic with a new lamp count. Anything you had dragged was reset.");
  }
  if (notes.includes("density-same")) {
    bits.push("This template doesn’t add or remove lamps that way. A subway map will take “more stations”.");
  }
  if (notes.includes("scale")) bits.push(`Outline is now ${design.widthMm} × ${design.heightMm} mm.`);
  if (notes.includes("speed")) bits.push(`Motion speed is ${design.motion.speed}.`);
  if (notes.includes("brightness")) bits.push(`Brightness step ${design.firmware.brightness} of 16.`);
  if (notes.includes("title")) bits.push(`Title is now “${design.title}”.`);
  if (notes.includes("label")) bits.push("Label is on the board. Drag it.");
  if (notes.includes("layer")) bits.push(`Weather layer is ${design.weatherLayer}.`);
  if (notes.includes("move")) bits.push("Nudged that part. You can also drag it.");
  if (notes.includes("color")) bits.push("Recoloured that line.");
  return bits.join(" ") || intro(design);
}

function intro(design: Design) {
  const lamps = design.elements.filter(isLed).length;
  const drive =
    design.drive.mode === "matrix"
      ? "scanned matrix (ICN2038 / ICN2012)"
      : `${design.drive.led} addressable lamps`;
  if (design.template === "ttc") {
    return `Toronto is on the bench. Line 1 is the yellow U, Line 2 runs green through Bloor, Line 4 is the short purple Sheppard spur — ${lamps} station lamps, ${drive}. Trains in the preview are simulated; a real board would poll TTC GTFS-realtime once a minute and refresh the lamps ten times a second, which is the cadence Traintrackr publishes for the NYC board. Drag any station. The parts list is on the right.`;
  }
  if (design.kind === "transit") {
    return `${design.title} is a schematic, not an official map — ${lamps} lamps, ${drive}. Pulses walk the lines. Drag stations until it feels like the city, then export the placement. The feed named in the file is a hint, not a live connection.`;
  }
  if (design.template === "us-weather") {
    return `A coarse United States, ${lamps} RGB cells on a scanned matrix. Rain is moving across it. Try “show temperature” or “show wind”. Traintrackr’s real colour US map is 1,024 lamps on a 400 × 260 mm board; this one stays sparse so you can drag a cell.`;
  }
  if (design.kind === "weather") {
    const standIn = design.tagline.includes("stands in")
      ? "I don’t know your city, so this one is Toronto — name a city to move it. "
      : "";
    return `${standIn}${design.title}: a ring for the sky, a rain column, a temperature bar. ${lamps} ${design.drive.mode === "addressable" ? design.drive.led : "matrix"} lamps. The preview invents the weather so you can see it move.`;
  }
  if (design.kind === "dashboard") {
    return `${design.title} uses the clock in this browser. Twelve hour lamps, twelve minute lamps, three bars, one notification. Addressable on purpose — Timetrackr, the small Traintrackr clock, is a different circuit (RP2040, no Wi-Fi, white 0805s).`;
  }
  return `Night Crossing: ${lamps} lamps in a grid, and a bird that is only a pattern of which ones are lit. Drag a lamp and the flight still crosses the field. No feed required.`;
}

function help(design: Design) {
  return `I still have “${design.title}” on the bench. Try “weather board for Lisbon”, “a bird at night”, “make the board black”, “use addressable LEDs”, “more stations”, or “move the ESP32 left”.`;
}

function nameAfter(raw: string, pattern: RegExp) {
  const match = raw.match(pattern);
  return match?.[1];
}

export function maskOr(value: string | undefined, fallback: Mask): Mask {
  return value === "black" || value === "green" ? value : fallback;
}
