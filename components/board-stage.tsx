"use client";

import { useEffect, useId, useRef, type PointerEvent as ReactPointerEvent } from "react";
import { lampAt } from "@/lib/animate";
import type { Design, LedElement } from "@/lib/types";
import { isLed } from "@/lib/types";

interface BoardStageProps {
  design: Design;
  interactive?: boolean;
  selectedId?: string | null;
  onSelect?: (id: string | null) => void;
  onMove?: (id: string, x: number, y: number) => void;
  onEditStart?: () => void;
  className?: string;
  showLake?: boolean;
}

export function BoardStage({
  design,
  interactive = false,
  selectedId,
  onSelect,
  onMove,
  onEditStart,
  className,
  showLake,
}: BoardStageProps) {
  const svgRef = useRef<SVGSVGElement>(null);
  const designRef = useRef(design);
  designRef.current = design;
  const uid = useId().replace(/:/g, "");
  const mask = design.mask === "black";
  const lake = showLake ?? design.template === "ttc";

  const sheenRef = useRef<SVGEllipseElement>(null);

  useEffect(() => {
    const root = svgRef.current;
    if (!root) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let frame = 0;
    let visible = true;
    const paint = (now: number) => {
      frame = 0;
      if (!visible && !reduce) return;
      const current = designRef.current;
      const t = reduce ? 2.6 : now / 1000;
      const byId = new Map<string, LedElement>();
      for (const el of current.elements) {
        if (isLed(el)) byId.set(el.id, el);
      }
      const lamps = root.querySelectorAll<SVGCircleElement>("[data-lamp]");
      const halos = root.querySelectorAll<SVGCircleElement>("[data-halo]");
      lamps.forEach((node) => {
        const led = node.dataset.lamp ? byId.get(node.dataset.lamp) : undefined;
        if (!led) return;
        const lamp = lampAt(current, led, t);
        node.setAttribute("fill", lamp.color);
        node.style.opacity = String(0.18 + lamp.level * 0.82);
      });
      halos.forEach((node) => {
        const led = node.dataset.halo ? byId.get(node.dataset.halo) : undefined;
        if (!led) return;
        const lamp = lampAt(current, led, t);
        node.setAttribute("fill", lamp.color);
        const wide = node.dataset.haloWide === "1";
        node.style.opacity = wide
          ? String(Math.max(0, (lamp.level - 0.22) * 0.72))
          : String(Math.max(0, lamp.level - 0.12) * 0.95);
      });
      if (sheenRef.current && !reduce) {
        const travel = (t * 36) % (current.heightMm + 70);
        sheenRef.current.setAttribute("cy", String(travel - 30));
      }
      if (!reduce && visible) frame = requestAnimationFrame(paint);
    };
    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      if (visible && !frame && !reduce) frame = requestAnimationFrame(paint);
    });
    observer.observe(root);
    frame = requestAnimationFrame(paint);
    return () => {
      observer.disconnect();
      cancelAnimationFrame(frame);
    };
  }, [design.id, design.elements.length, design.kind, design.weatherLayer, design.motion.speed]);

  function toMm(event: ReactPointerEvent) {
    const svg = svgRef.current;
    if (!svg) return null;
    const point = svg.createSVGPoint();
    point.x = event.clientX;
    point.y = event.clientY;
    const matrix = svg.getScreenCTM();
    if (!matrix) return null;
    const mapped = point.matrixTransform(matrix.inverse());
    return { x: mapped.x, y: mapped.y };
  }

  function beginDrag(event: React.PointerEvent, id: string) {
    if (!interactive) return;
    event.stopPropagation();
    onEditStart?.();
    event.currentTarget.setPointerCapture(event.pointerId);
    onSelect?.(id);
    const start = toMm(event);
    const element = design.elements.find((el) => el.id === id);
    if (!start || !element) return;
    const offsetX = element.x - start.x;
    const offsetY = element.y - start.y;
    let queued = 0;
    let last: PointerEvent | null = null;
    const flush = () => {
      queued = 0;
      const ev = last;
      const svg = svgRef.current;
      if (!ev || !svg) return;
      const point = svg.createSVGPoint();
      point.x = ev.clientX;
      point.y = ev.clientY;
      const matrix = svg.getScreenCTM();
      if (!matrix) return;
      const mapped = point.matrixTransform(matrix.inverse());
      const x = clamp(mapped.x + offsetX, 8, designRef.current.widthMm - 8);
      const y = clamp(mapped.y + offsetY, 8, designRef.current.heightMm - 8);
      onMove?.(id, Math.round(x * 10) / 10, Math.round(y * 10) / 10);
    };
    const move = (ev: PointerEvent) => {
      last = ev;
      if (queued) return;
      queued = requestAnimationFrame(flush);
    };
    const up = () => {
      if (queued) cancelAnimationFrame(queued);
      flush();
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
    };
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
  }

  const groups = new Map<string, LedElement[]>();
  for (const el of design.elements) {
    if (!isLed(el) || !el.group || el.role === "sky") continue;
    const list = groups.get(el.group) ?? [];
    list.push(el);
    groups.set(el.group, list);
  }

  const usb = design.elements.find((el) => el.type === "usb");
  const reg = design.elements.find((el) => el.type === "regulator");
  const mcu = design.elements.find((el) => el.type === "mcu");

  return (
    <svg
      ref={svgRef}
      viewBox={`0 0 ${design.widthMm} ${design.heightMm}`}
      className={className}
      role="img"
      aria-label={`${design.title}. ${design.elements.filter(isLed).length} lamps.`}
      onPointerDown={() => interactive && onSelect?.(null)}
    >
      <defs>
        <linearGradient id={`${uid}-mask`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor={mask ? "#1a1814" : "#167246"} />
          <stop offset="0.45" stopColor={mask ? "#0e0d0b" : "#0c5a36"} />
          <stop offset="1" stopColor={mask ? "#070706" : "#063221"} />
        </linearGradient>
        <filter id={`${uid}-bloom`} x="-180%" y="-180%" width="460%" height="460%" colorInterpolationFilters="sRGB">
          <feGaussianBlur in="SourceGraphic" stdDeviation="3.4" result="wide" />
          <feGaussianBlur in="SourceGraphic" stdDeviation="0.9" result="tight" />
          <feMerge>
            <feMergeNode in="wide" />
            <feMergeNode in="tight" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>
        <filter id={`${uid}-grain`}>
          <feTurbulence type="fractalNoise" baseFrequency="0.85" numOctaves="2" stitchTiles="stitch" />
          <feColorMatrix type="saturate" values="0" />
        </filter>
        <radialGradient id={`${uid}-lens`} cx="35%" cy="30%" r="70%">
          <stop offset="0" stopColor="#ffffff" stopOpacity="0.95" />
          <stop offset="0.35" stopColor="#ffffff" stopOpacity="0.25" />
          <stop offset="1" stopColor="#000000" stopOpacity="0.15" />
        </radialGradient>
      </defs>

      <rect x="0" y="0" width={design.widthMm} height={design.heightMm} rx="5" fill={`url(#${uid}-mask)`} />
      <rect
        x="1.2"
        y="1.2"
        width={design.widthMm - 2.4}
        height={design.heightMm - 2.4}
        rx="4"
        fill="none"
        stroke={mask ? "#3a342c" : "#d7b56a"}
        strokeOpacity="0.45"
        strokeWidth="0.6"
      />
      <rect
        width={design.widthMm}
        height={design.heightMm}
        filter={`url(#${uid}-grain)`}
        opacity="0.13"
        style={{ mixBlendMode: "overlay" }}
      />

      {lake && (
        <ellipse cx="112" cy="258" rx="52" ry="16" fill="#c6a15a" opacity="0.28" />
      )}
      <ellipse
        ref={sheenRef}
        cx={design.widthMm / 2}
        cy={-30}
        rx={design.widthMm * 0.62}
        ry={Math.max(10, design.heightMm * 0.07)}
        fill="#fff6e4"
        opacity="0.055"
        pointerEvents="none"
      />

      {Array.from(groups.entries()).map(([group, leds]) => {
        const ordered = [...leds].sort((a, b) => (a.order ?? 0) - (b.order ?? 0));
        if (ordered.length < 2) return null;
        const d = ordered.map((led, i) => `${i === 0 ? "M" : "L"} ${led.x} ${led.y}`).join(" ");
        if (!shouldTrace(ordered)) return null;
        return (
          <g key={group}>
            <path
              d={d}
              fill="none"
              stroke="#e0b15a"
              strokeWidth="0.85"
              strokeLinejoin="round"
              strokeLinecap="round"
              opacity="0.92"
            />
            <path
              d={d}
              className="phosphor-current"
              fill="none"
              stroke="#fff1c9"
              strokeWidth="0.55"
              strokeLinejoin="round"
              strokeLinecap="round"
            />
          </g>
        );
      })}

      {usb && reg && (
        <path
          d={`M ${usb.x} ${usb.y} L ${reg.x} ${reg.y}`}
          stroke="#e0b15a"
          strokeWidth="1.15"
          fill="none"
          strokeLinecap="round"
        />
      )}
      {reg && mcu && (
        <path
          d={`M ${reg.x} ${reg.y} L ${mcu.x - 8} ${mcu.y + 2}`}
          stroke="#e0b15a"
          strokeWidth="1.15"
          fill="none"
          strokeLinecap="round"
        />
      )}
      {mcu &&
        Array.from(groups.values()).map((leds) => {
          const ordered = [...leds].sort((a, b) => (a.order ?? 0) - (b.order ?? 0));
          const first = ordered[0];
          if (!first || !shouldTrace(ordered)) return null;
          return (
            <path
              key={`bus-${first.id}`}
              d={`M ${mcu.x + 6} ${mcu.y - 6} L ${first.x} ${first.y}`}
              stroke="#e0b15a"
              strokeOpacity="0.35"
              strokeWidth="0.4"
              fill="none"
            />
          );
        })}

      {design.elements.map((el) => {
        if (el.type === "led") {
          const selected = selectedId === el.id;
          return (
            <g
              key={el.id}
              onPointerDown={(event) => beginDrag(event, el.id)}
              style={{ cursor: interactive ? "grab" : "default" }}
            >
              <circle data-halo={el.id} data-halo-wide="1" cx={el.x} cy={el.y} r="5.6" filter={`url(#${uid}-bloom)`} opacity="0.35" />
              <circle data-halo={el.id} cx={el.x} cy={el.y} r="2.8" filter={`url(#${uid}-bloom)`} opacity="0.55" />
              <circle cx={el.x} cy={el.y} r="2.15" fill="none" stroke="#e7c98a" strokeWidth="0.45" />
              <circle data-lamp={el.id} cx={el.x} cy={el.y} r="1.45" />
              <circle cx={el.x - 0.35} cy={el.y - 0.4} r="1.45" fill={`url(#${uid}-lens)`} pointerEvents="none" />
              {selected && (
                <circle cx={el.x} cy={el.y} r="3.3" fill="none" stroke="#f3ecdf" strokeWidth="0.35" strokeDasharray="0.8 0.7" />
              )}
            </g>
          );
        }
        if (el.type === "label") {
          return (
            <text
              key={el.id}
              x={el.x}
              y={el.y}
              textAnchor="middle"
              fill="#f4efe2"
              opacity="0.86"
              fontSize={el.size ?? 4}
              fontFamily="ui-sans-serif, sans-serif"
              letterSpacing="0.14em"
              style={{ cursor: interactive ? "grab" : "default" }}
              onPointerDown={(event) => beginDrag(event, el.id)}
            >
              {el.text}
            </text>
          );
        }
        if (el.type === "mcu") {
          return (
            <g key={el.id} onPointerDown={(event) => beginDrag(event, el.id)} style={{ cursor: interactive ? "grab" : "default" }}>
              <rect x={el.x - 16} y={el.y - 9} width="32" height="18" rx="1.2" fill="#1b1c18" stroke="#d7b56a" strokeWidth="0.4" />
              {Array.from({ length: 8 }, (_, i) => (
                <rect key={i} x={el.x - 14 + i * 3.4} y={el.y - 11.2} width="1.5" height="2.2" fill="#e0b15a" />
              ))}
              <text x={el.x} y={el.y + 1.4} textAnchor="middle" fill="#f3ecdf" fontSize="3.2" fontFamily="ui-sans-serif, sans-serif">
                ESP32
              </text>
              {selectedId === el.id && (
                <rect x={el.x - 18} y={el.y - 13} width="36" height="26" fill="none" stroke="#f3ecdf" strokeDasharray="1 0.8" strokeWidth="0.35" />
              )}
            </g>
          );
        }
        if (el.type === "usb") {
          return (
            <g key={el.id} onPointerDown={(event) => beginDrag(event, el.id)} style={{ cursor: interactive ? "grab" : "default" }}>
              <rect x={el.x - 6} y={el.y - 3.2} width="12" height="6.4" rx="1.6" fill="#c9ccd1" stroke="#8d9398" strokeWidth="0.3" />
              <rect x={el.x - 2.2} y={el.y - 1.3} width="4.4" height="2.6" rx="0.4" fill="#5d6368" />
              <text x={el.x} y={el.y + 8} textAnchor="middle" fill="#f4efe2" fontSize="2.6" fontFamily="ui-sans-serif, sans-serif">
                USB-C
              </text>
            </g>
          );
        }
        return (
          <g key={el.id} onPointerDown={(event) => beginDrag(event, el.id)} style={{ cursor: interactive ? "grab" : "default" }}>
            <rect x={el.x - 3.2} y={el.y - 2.4} width="6.4" height="4.8" rx="0.4" fill="#222" stroke="#e0b15a" strokeWidth="0.3" />
            <circle cx={el.x - 4.4} cy={el.y + 2.2} r="0.7" fill="#e0b15a" />
            <circle cx={el.x} cy={el.y + 3.4} r="0.7" fill="#e0b15a" />
            <circle cx={el.x + 4.4} cy={el.y + 2.2} r="0.7" fill="#e0b15a" />
            <text x={el.x} y={el.y + 9} textAnchor="middle" fill="#f4efe2" fontSize="2.4" fontFamily="ui-sans-serif, sans-serif">
              3V3
            </text>
          </g>
        );
      })}

      {[
        [7, 7],
        [design.widthMm - 7, 7],
        [7, design.heightMm - 7],
        [design.widthMm - 7, design.heightMm - 7],
      ].map(([x, y]) => (
        <g key={`${x}-${y}`}>
          <circle cx={x} cy={y} r="2.3" fill="#070806" stroke="#e0b15a" strokeWidth="0.45" />
          <circle cx={x} cy={y} r="1.1" fill="#1a140c" />
        </g>
      ))}
    </svg>
  );
}

function shouldTrace(leds: LedElement[]) {
  const role = leds[0]?.role;
  return (
    role === "station" ||
    role === "temp" ||
    role === "rain" ||
    role === "clock-hour" ||
    role === "clock-minute" ||
    role === "bar"
  );
}

function clamp(n: number, min: number, max: number) {
  return Math.max(min, Math.min(max, n));
}
