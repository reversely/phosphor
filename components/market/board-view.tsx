"use client";

import { FlipHorizontal2, Search } from "lucide-react";
import { type CSSProperties, useCallback, useRef, useState } from "react";

interface Props {
  top: string;
  bottom?: string | null;
  widthMm: number;
  heightMm: number;
  title: string;
  /** Tilt toward the pointer and catch the light. */
  interactive?: boolean;
  /** Show flip and loupe controls under the board. */
  controls?: boolean;
  /** Drift slowly, for hero placements. */
  float?: boolean;
  className?: string;
  priority?: boolean;
}

/**
 * A rendered board treated as an object: it tilts toward the pointer, a highlight slides across the
 * gold, it turns over to show the back, and a loupe shows the copper up close.
 */
export function BoardView({ top, bottom, widthMm, heightMm, title, interactive = true, controls = false, float = false, className = "", priority = false }: Props) {
  const ref = useRef<HTMLDivElement>(null);
  const [flipped, setFlipped] = useState(false);
  const [loupe, setLoupe] = useState(false);
  const [lens, setLens] = useState<{ x: number; y: number; w: number; h: number } | null>(null);

  const onMove = useCallback(
    (e: React.PointerEvent<HTMLDivElement>) => {
      const el = ref.current;
      if (!el) return;
      const r = el.getBoundingClientRect();
      const x = (e.clientX - r.left) / r.width;
      const y = (e.clientY - r.top) / r.height;
      el.style.setProperty("--mx", `${(flipped ? 1 - x : x) * 100}%`);
      el.style.setProperty("--my", `${y * 100}%`);
      el.style.setProperty("--rx", `${(0.5 - y) * 9}deg`);
      el.style.setProperty("--ry", `${(x - 0.5) * 11}deg`);
      if (loupe) setLens({ x: e.clientX - r.left, y: e.clientY - r.top, w: r.width, h: r.height });
    },
    [flipped, loupe],
  );

  const onLeave = useCallback(() => {
    const el = ref.current;
    if (el) {
      el.style.setProperty("--rx", "0deg");
      el.style.setProperty("--ry", "0deg");
      el.style.setProperty("--mx", "30%");
      el.style.setProperty("--my", "20%");
    }
    setLens(null);
  }, []);

  const face = (src: string, back: boolean) => (
    <div className="board-face" style={back ? { transform: "rotateY(180deg)" } : undefined}>
      {/* eslint-disable-next-line @next/next/no-img-element -- vector renders, sized by the frame */}
      <img src={src} alt={back ? `${title}, back` : title} draggable={false} loading={priority ? "eager" : "lazy"} decoding="async" className="board-img" />
      <div className="board-sheen" style={{ WebkitMaskImage: `url("${src}")`, maskImage: `url("${src}")` } as CSSProperties} />
    </div>
  );

  const shown = flipped && bottom ? bottom : top;
  const zoom = 3.5;

  return (
    <div className={className}>
      <div
        ref={ref}
        className={`board-stage ${interactive ? "is-interactive" : ""} ${float ? "is-floating" : ""} ${loupe ? "cursor-none" : ""}`}
        style={{ aspectRatio: `${widthMm} / ${heightMm}` } as CSSProperties}
        onPointerMove={interactive ? onMove : undefined}
        onPointerLeave={interactive ? onLeave : undefined}
      >
        <div className="board-card" style={{ transform: `rotateX(var(--rx, 0deg)) rotateY(calc(var(--ry, 0deg) + ${flipped ? 180 : 0}deg))` }}>
          {face(top, false)}
          {bottom ? face(bottom, true) : null}
        </div>
        {loupe && lens ? (
          <div
            aria-hidden
            className="pointer-events-none absolute z-10 size-44 rounded-full border border-white/40 shadow-[0_10px_40px_rgba(0,0,0,0.7)]"
            style={{
              left: lens.x - 88,
              top: lens.y - 88,
              backgroundColor: "#0b0b0b",
              backgroundImage: `url("${shown}")`,
              backgroundRepeat: "no-repeat",
              backgroundSize: `${lens.w * zoom}px ${lens.h * zoom}px`,
              backgroundPosition: `${-(flipped ? lens.w - lens.x : lens.x) * zoom + 88}px ${-lens.y * zoom + 88}px`,
              transform: flipped ? "scaleX(-1)" : undefined,
            }}
          />
        ) : null}
      </div>
      {controls ? (
        <div className="mt-6 flex justify-center gap-2">
          {bottom ? (
            <button type="button" onClick={() => setFlipped((f) => !f)} className="market-chip" aria-pressed={flipped}>
              <FlipHorizontal2 className="size-4" />
              {flipped ? "Show front" : "Show back"}
            </button>
          ) : null}
          <button type="button" onClick={() => setLoupe((l) => !l)} className="market-chip" aria-pressed={loupe}>
            <Search className="size-4" />
            {loupe ? "Loupe on" : "Loupe"}
          </button>
        </div>
      ) : null}
    </div>
  );
}
