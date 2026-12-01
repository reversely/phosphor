"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { BoardStage } from "@/components/board-stage";
import { BomPanel } from "@/components/bom-panel";
import { ChatPanel, type ChatMessage } from "@/components/chat-panel";
import { Button, buttonVariants } from "@/components/ui/button";
import { interpret } from "@/lib/chat/interpret";
import { artworkSvg, bomCsv, designFilename, designSpec, firmwareStub, gerberNote } from "@/lib/export-files";
import { getSample, TTC } from "@/lib/boards";
import { ledCount } from "@/lib/bom";
import { loadDesign, loadPublished, publishDesign, saveDesign } from "@/lib/storage";
import type { Design } from "@/lib/types";

const greeting: ChatMessage = {
  role: "assistant",
  content:
    "The Toronto subway is on the bench: Line 1 in yellow, Line 2 in green, Line 4 in purple. Trains are simulated. Ask for a weather board, a desk clock, or a bird — or tell me to make this one black.",
  source: "rules",
};

type Tab = "board" | "chat" | "parts";

export function StudioApp() {
  const params = useSearchParams();
  const requested = params.get("design");
  const [design, setDesign] = useState<Design | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([greeting]);
  const [pending, setPending] = useState(false);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [tab, setTab] = useState<Tab>("board");
  const [note, setNote] = useState<string | null>(null);
  const history = useRef<Design[]>([]);
  const ready = useRef(false);

  useEffect(() => {
    let next: Design | null = null;
    if (requested) {
      next = getSample(requested) ?? loadPublished().find((item) => item.id === requested) ?? null;
    }
    if (!next) next = loadDesign() ?? structuredClone(TTC);
    setDesign(structuredClone(next));
    ready.current = true;
  }, [requested]);

  useEffect(() => {
    if (design && ready.current) saveDesign(design);
  }, [design]);

  useEffect(() => {
    function onKey(event: KeyboardEvent) {
      const target = event.target as HTMLElement | null;
      if (target && (target.tagName === "INPUT" || target.tagName === "TEXTAREA")) return;
      if (!design) return;
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "z") {
        event.preventDefault();
        undo();
        return;
      }
      if (!selectedId) return;
      const step = event.shiftKey ? 5 : 1;
      const delta =
        event.key === "ArrowLeft"
          ? [-step, 0]
          : event.key === "ArrowRight"
            ? [step, 0]
            : event.key === "ArrowUp"
              ? [0, -step]
              : event.key === "ArrowDown"
                ? [0, step]
                : null;
      if (delta) {
        event.preventDefault();
        nudge(selectedId, delta[0], delta[1]);
      }
      if (event.key === "Backspace" || event.key === "Delete") {
        const selected = design.elements.find((el) => el.id === selectedId);
        if (selected?.type === "led") {
          event.preventDefault();
          snapshot();
          setDesign({
            ...design,
            elements: design.elements.filter((el) => el.id !== selectedId),
          });
          setSelectedId(null);
        }
      }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  function snapshot() {
    if (design) history.current.push(structuredClone(design));
  }

  function undo() {
    const previous = history.current.pop();
    if (previous) setDesign(previous);
  }

  function nudge(id: string, dx: number, dy: number) {
    if (!design) return;
    setDesign({
      ...design,
      elements: design.elements.map((el) =>
        el.id === id
          ? {
              ...el,
              x: Math.round(Math.min(design.widthMm - 8, Math.max(8, el.x + dx)) * 10) / 10,
              y: Math.round(Math.min(design.heightMm - 8, Math.max(8, el.y + dy)) * 10) / 10,
            }
          : el,
      ),
    });
  }

  function move(id: string, x: number, y: number) {
    setDesign((current) => {
      if (!current) return current;
      return {
        ...current,
        elements: current.elements.map((el) => (el.id === id ? { ...el, x, y } : el)),
      };
    });
  }

  async function send(text: string) {
    if (!design) return;
    setMessages((items) => [...items, { role: "user", content: text }]);
    setPending(true);
    try {
      const response = await fetch("/api/v1/chat", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ message: text, design }),
      });
      if (!response.ok) throw new Error("chat failed");
      const data = (await response.json()) as {
        reply: string;
        design: Design | null;
        source: "rules" | "llm";
      };
      if (data.design) {
        snapshot();
        setDesign(data.design);
      }
      setMessages((items) => [...items, { role: "assistant", content: data.reply, source: data.source }]);
    } catch {
      const local = interpret(text, design);
      if (local.design) {
        snapshot();
        setDesign(local.design);
      }
      setMessages((items) => [
        ...items,
        { role: "assistant", content: local.reply, source: "rules" },
      ]);
    } finally {
      setPending(false);
      setTab("board");
    }
  }

  function patch(recipe: (current: Design) => Design) {
    if (!design) return;
    snapshot();
    setDesign(recipe(design));
  }

  if (!design) {
    return <div className="px-6 py-16 text-cream/60">Setting the board on the bench…</div>;
  }

  const driveLabel = design.drive.mode === "matrix" ? "Matrix drivers" : design.drive.led;

  return (
    <div className="mx-auto flex w-full max-w-[1440px] flex-1 flex-col px-3 py-3 sm:px-4">
      <div className="mb-3 flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-[11px] tracking-[0.16em] text-copper uppercase">
            {design.sample ? "Sample design" : "Your design"} · simulated preview
          </p>
          <h1 className="font-serif text-3xl tracking-tight">{design.title}</h1>
          <p className="mt-1 max-w-2xl text-sm text-cream/65">{design.tagline}</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button type="button" variant="outline" onClick={undo} className="h-9">
            Undo
          </Button>
          <Button
            type="button"
            variant="outline"
            className="h-9"
            onClick={() => {
              const saved = publishDesign(design);
              setNote(`Saved “${saved.title}” in this browser’s gallery.`);
            }}
          >
            Save to gallery
          </Button>
          <Button type="button" variant="outline" className="h-9" onClick={() => download(design, "json")}>
            JSON
          </Button>
          <Button type="button" variant="outline" className="h-9" onClick={() => download(design, "csv")}>
            BOM CSV
          </Button>
          <Button type="button" variant="outline" className="h-9" onClick={() => download(design, "firmware")}>
            Firmware stub
          </Button>
          <Link
            href="/order"
            onClick={() => saveDesign(design)}
            className={buttonVariants({ variant: "default", className: "h-9 px-3" })}
          >
            Place a demo order
          </Link>
        </div>
      </div>
      {note && <p className="mb-3 text-sm text-copper">{note}</p>}

      <div className="mb-3 flex gap-1 lg:hidden">
        {(["board", "chat", "parts"] as Tab[]).map((item) => (
          <button
            key={item}
            type="button"
            onClick={() => setTab(item)}
            className={`rounded-full px-3 py-1 text-sm capitalize ${tab === item ? "bg-copper text-[#1a1208]" : "bg-white/6 text-cream/70"}`}
          >
            {item}
          </button>
        ))}
      </div>

      <div className="grid min-h-0 flex-1 gap-3 lg:grid-cols-[320px_minmax(0,1fr)_340px] lg:grid-rows-1">
        <section className={`${tab === "chat" ? "block" : "hidden"} overflow-hidden rounded-2xl border border-copper/15 bg-[#12140f] lg:block`}>
          <ChatPanel messages={messages} pending={pending} onSend={send} />
        </section>
        <section className={`${tab === "board" ? "flex" : "hidden"} min-h-[520px] flex-col rounded-2xl border border-copper/15 bg-[#0c0f0c] lg:flex`}>
          <div className="flex flex-wrap items-center gap-1.5 border-b border-white/6 px-3 py-2 text-xs text-cream/70">
            <span>
              {ledCount(design)} LEDs · {driveLabel} · {design.widthMm}×{design.heightMm} mm
            </span>
            <span className="mx-1 text-cream/25">|</span>
            <Toggle
              on={design.mask === "green"}
              label="Green"
              onClick={() => patch((current) => ({ ...current, mask: "green" }))}
            />
            <Toggle
              on={design.mask === "black"}
              label="Black"
              onClick={() => patch((current) => ({ ...current, mask: "black" }))}
            />
            <Toggle
              on={design.drive.mode === "matrix"}
              label="Drivers"
              onClick={() =>
                patch((current) => ({
                  ...current,
                  drive: {
                    mode: "matrix",
                    ledPackage: current.template === "us-weather" ? "3528-rgb" : "0805",
                    columnDriver: "ICN2038",
                    rowDriver: "ICN2012",
                    scanRows: 8,
                  },
                }))
              }
            />
            <Toggle
              on={design.drive.mode === "addressable"}
              label="SK6812"
              onClick={() =>
                patch((current) => ({ ...current, drive: { mode: "addressable", led: "SK6812" } }))
              }
            />
            {design.kind === "weather" &&
              (["precip", "temp", "wind"] as const).map((layer) => (
                <Toggle
                  key={layer}
                  on={design.weatherLayer === layer}
                  label={layer}
                  onClick={() => patch((current) => ({ ...current, weatherLayer: layer }))}
                />
              ))}
          </div>
          <div className="relative min-h-0 flex-1 p-3">
            <div className="absolute inset-3 rounded-xl bg-[radial-gradient(ellipse_at_center,rgba(228,181,106,0.08),transparent_62%)]" />
            <BoardStage
              design={design}
              interactive
              selectedId={selectedId}
              onSelect={setSelectedId}
              onMove={move}
              onEditStart={snapshot}
              className="relative h-full w-full"
            />
          </div>
          <p className="px-4 pb-3 text-xs text-cream/45">
            Drag a lamp, a label, or the ESP32. Arrow keys nudge. Delete removes a lamp.{" "}
            {design.dataSource.simulated ? "Preview is simulated." : "Live feed configured."}{" "}
            <button type="button" className="underline" onClick={() => download(design, "svg")}>
              Artwork SVG
            </button>
            {" · "}
            <button type="button" className="underline" onClick={() => download(design, "gerber")}>
              Gerber note
            </button>
          </p>
        </section>
        <section className={`${tab === "parts" ? "block" : "hidden"} overflow-hidden rounded-2xl border border-copper/15 bg-[#12140f] lg:block`}>
          <BomPanel design={design} />
        </section>
      </div>
    </div>
  );
}

function Toggle({ on, label, onClick }: { on: boolean; label: string; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`rounded-full px-2 py-0.5 capitalize ${on ? "bg-copper text-[#1a1208]" : "bg-white/6 text-cream/70"}`}
    >
      {label}
    </button>
  );
}

function download(design: Design, format: "json" | "csv" | "firmware" | "gerber" | "svg") {
  const file =
    format === "json"
      ? { name: designFilename(design, "json"), type: "application/json", body: JSON.stringify(designSpec(design), null, 2) }
      : format === "csv"
        ? { name: designFilename(design, "csv"), type: "text/csv", body: bomCsv(design) }
        : format === "firmware"
          ? { name: designFilename(design, "ino"), type: "text/plain", body: firmwareStub(design) }
          : format === "svg"
            ? { name: designFilename(design, "svg"), type: "image/svg+xml", body: artworkSvg(design) }
            : { name: designFilename(design, "txt"), type: "text/plain", body: gerberNote(design) };
  const blob = new Blob([file.body], { type: file.type });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = file.name;
  anchor.click();
  URL.revokeObjectURL(url);
}
