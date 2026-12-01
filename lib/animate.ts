import type { Design, LedElement } from "./types";

export interface Lamp {
  color: string;
  /** 0–1, used for the halo. */
  level: number;
}

const PRECIP = [
  { t: 0.18, color: "#07140f" },
  { t: 0.34, color: "#7ec8e3" },
  { t: 0.48, color: "#3dba6c" },
  { t: 0.62, color: "#f0d15a" },
  { t: 0.76, color: "#e25b3a" },
  { t: 0.88, color: "#b15cff" },
  { t: 1.01, color: "#f7f4ee" },
];

export function lampAt(design: Design, led: LedElement, t: number, now = new Date()): Lamp {
  const speed = design.motion.speed || 1;
  if (design.kind === "transit" && led.role === "station") {
    return transitLamp(design, led, t, speed);
  }
  if (design.kind === "weather") {
    return weatherLamp(design, led, t, speed);
  }
  if (design.kind === "dashboard") {
    return dashboardLamp(led, t, speed, now);
  }
  if (design.kind === "art") {
    return birdLamp(led, t, speed);
  }
  return { color: led.color, level: 0.45 };
}

function transitLamp(design: Design, led: LedElement, t: number, speed: number): Lamp {
  const group = led.group ?? "line";
  const mates = design.elements.filter(
    (el): el is LedElement =>
      el.type === "led" && el.role === "station" && el.group === group,
  );
  const count = Math.max(mates.length, 1);
  const index = led.order ?? 0;
  const trains = design.motion.trains?.[group] ?? (count > 12 ? 3 : count > 6 ? 2 : 1);
  let level = 0.28;
  for (let i = 0; i < trains; i++) {
    const dir = i % 2 === 0 ? 1 : -1;
    const pace = (0.055 + i * 0.018) * speed;
    let head = (t * pace * dir + i * (count / trains)) % count;
    if (head < 0) head += count;
    let d = Math.abs(index - head);
    d = Math.min(d, count - d);
    level = Math.max(level, Math.exp(-(d * d) / 0.42));
  }
  return { color: mixWhite(led.color, clamp01((level - 0.35) / 0.65)), level };
}

function weatherLamp(design: Design, led: LedElement, t: number, speed: number): Lamp {
  const layer = design.weatherLayer ?? "precip";
  const nx = led.x / design.widthMm;
  const ny = led.y / design.heightMm;
  if (led.role === "temp" || layer === "temp") {
    const warmth = clamp01(ny * 0.75 + 0.15 * Math.sin(t * 0.35 * speed + nx * 4));
    if (led.role === "temp") {
      const lit = warmth * 8 > (led.b ?? 0);
      return { color: mixHex("#7eb6ff", "#ff8a3d", warmth), level: lit ? 0.92 : 0.07 };
    }
    return { color: mixHex("#7eb6ff", "#ff8a3d", warmth), level: 0.55 + warmth * 0.4 };
  }
  if (led.role === "rain") {
    const drop = (t * 1.4 * speed + (led.a ?? 0) * 0.37) % 1;
    const on = drop > 0.55 ? (drop - 0.55) / 0.45 : 0;
    return { color: "#9fd7ff", level: on };
  }
  if (led.role === "sky") {
    const phase = 0.5 + 0.5 * Math.sin(t * 0.25 * speed);
    const color = mixHex("#ffd27a", "#8ec8ff", phase);
    const tw = 0.55 + 0.45 * Math.sin(t * 1.6 + (led.a ?? 0));
    return { color, level: 0.35 + phase * 0.5 * tw };
  }
  const field =
    0.5 +
    0.28 * Math.sin(nx * 9 + t * 0.55 * speed) +
    0.22 * Math.cos(ny * 7 - t * 0.33 * speed);
  if (layer === "wind") {
    const gust = clamp01(field);
    return { color: "#f4f1ea", level: 0.08 + gust * 0.9 };
  }
  const f = clamp01(field);
  let color = PRECIP[0].color;
  for (const stop of PRECIP) {
    if (f <= stop.t) {
      color = stop.color;
      break;
    }
  }
  const dry = f < 0.2;
  return { color, level: dry ? 0.04 : 0.35 + f * 0.65 };
}

function dashboardLamp(led: LedElement, t: number, speed: number, now: Date): Lamp {
  const hours = now.getHours();
  const minutes = now.getMinutes();
  const seconds = now.getSeconds() + now.getMilliseconds() / 1000;
  if (led.role === "clock-hour") {
    const active = hours % 12;
    const idx = led.a ?? 0;
    const on = idx === active;
    const neighbor = idx === (active + 11) % 12 || idx === (active + 1) % 12;
    return { color: on ? "#fff4d2" : "#e4b56a", level: on ? 1 : neighbor ? 0.28 : 0.1 };
  }
  if (led.role === "clock-minute") {
    const slot = Math.floor(minutes / 5) % 12;
    const idx = led.a ?? 0;
    const sweep = (minutes * 60 + seconds) / 3600;
    const on = idx === slot;
    return {
      color: "#f7f1e4",
      level: on ? 0.95 : Math.abs(((idx / 12) - sweep + 1) % 1) < 0.08 ? 0.4 : 0.08,
    };
  }
  if (led.role === "bar") {
    const idx = led.a ?? 0;
    const step = led.b ?? 0;
    const height = 0.35 + 0.55 * (0.5 + 0.5 * Math.sin(t * (0.7 + idx * 0.15) * speed + idx));
    const lit = step / 5 < height;
    const palette = ["#e4b56a", "#7dcea0", "#8eb6ff"];
    return { color: palette[idx % palette.length], level: lit ? 0.85 : 0.06 };
  }
  if (led.role === "notify") {
    const pulse = 0.5 + 0.5 * Math.sin(t * 3.2 * speed);
    const burst = pulse > 0.82;
    return { color: burst ? "#ffd0c2" : "#e07a62", level: 0.15 + pulse * 0.85 };
  }
  return { color: led.color, level: 0.4 };
}

function birdLamp(led: LedElement, t: number, speed: number): Lamp {
  const col = led.a ?? 0;
  const row = led.b ?? 0;
  const xHead = ((t * 1.15 * speed) % 14) - 2;
  const flap = Math.sin(t * 9 * speed) > 0;
  const shape: Array<[number, number]> = [
    [1, -1],
    [2, -1],
    [0, 0],
    [1, 0],
    [2, 0],
    [3, 0],
    [1, 1],
    [2, 1],
    [0, flap ? -2 : 2],
  ];
  let level = 0.035;
  let color = "#16343a";
  const ages: Array<[number, number, string]> = [
    [0, 1, "#ffe1b0"],
    [1.7, 0.55, "#8fd0c8"],
    [3.2, 0.28, "#2f6f78"],
  ];
  for (const [age, alpha, tint] of ages) {
    for (const [dc, dr] of shape) {
      const cx = xHead - age + dc;
      const cy = 2 + dr;
      if (Math.hypot(col - cx, row - cy) < 0.55 && alpha > level) {
        level = alpha;
        color = tint;
      }
    }
  }
  return { color, level };
}

export function mixWhite(hex: string, amount: number) {
  return mixHex(hex, "#fff8ea", clamp01(amount));
}

export function mixHex(a: string, b: string, t: number) {
  const A = rgb(a);
  const B = rgb(b);
  const u = clamp01(t);
  const c = A.map((v, i) => Math.round(v + (B[i] - v) * u));
  return `#${c.map((v) => v.toString(16).padStart(2, "0")).join("")}`;
}

function rgb(hex: string): [number, number, number] {
  const h = hex.replace("#", "");
  const n = h.length === 3 ? h.split("").map((c) => c + c).join("") : h;
  const v = Number.parseInt(n, 16);
  return [(v >> 16) & 255, (v >> 8) & 255, v & 255];
}

function clamp01(n: number) {
  return Math.max(0, Math.min(1, n));
}
