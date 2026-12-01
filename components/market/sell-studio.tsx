"use client";

import { Check, Upload, X } from "lucide-react";
import Link from "next/link";
import { useCallback, useRef, useState } from "react";
import type { Finish, Licence, MaskColor, SilkColor } from "@/lib/market/pieces";
import { addListing } from "@/lib/market/storage";
import { BoardView } from "./board-view";
import { useSvgUrl } from "./svg-url";

const MASKS: MaskColor[] = ["Matte black", "Black", "White", "Green", "Matte green", "Blue", "Red", "Purple", "Yellow"];
const SILKS: SilkColor[] = ["White", "Black", "Yellow"];
const FINISHES: { value: Finish; label: string }[] = [
  { value: "ENIG", label: "ENIG gold" },
  { value: "HASL lead free", label: "HASL silver" },
];
const LICENCE_OPTIONS: { value: Licence; label: string; detail: string }[] = [
  { value: "personal", label: "Personal build", detail: "Buyers order boards for themselves." },
  { value: "small-run", label: "Small run", detail: "Buyers may sell up to 50 boards, crediting you." },
  { value: "open", label: "Open licence", detail: "CC BY-SA 4.0. Anyone may build, change and share." },
];

interface Inspection {
  checks: { label: string; required: boolean; file: string | null }[];
  missing: string[];
  widthMm?: number;
  heightMm?: number;
  render: { top: string; bottom: string } | null;
  error?: string;
}

export function SellStudio() {
  const [zip, setZip] = useState<{ name: string; data: ArrayBuffer } | null>(null);
  const [look, setLook] = useState<{ mask: MaskColor; silk: SilkColor; finish: Finish }>({ mask: "Matte black", silk: "White", finish: "ENIG" });
  const [result, setResult] = useState<Inspection | null>(null);
  const [busy, setBusy] = useState(false);
  const [failure, setFailure] = useState<string | null>(null);
  const [published, setPublished] = useState<string | null>(null);
  const [form, setForm] = useState({ title: "", maker: "", price: "20", licence: "personal" as Licence, story: "" });
  const input = useRef<HTMLInputElement>(null);
  const topUrl = useSvgUrl(result?.render?.top);
  const bottomUrl = useSvgUrl(result?.render?.bottom);

  const inspect = useCallback(async (data: ArrayBuffer, l: typeof look) => {
    setBusy(true);
    setFailure(null);
    try {
      const q = new URLSearchParams({ mask: l.mask, silk: l.silk, finish: l.finish });
      const res = await fetch(`/api/inspect?${q}`, { method: "POST", body: data, headers: { "content-type": "application/zip" } });
      const body = (await res.json()) as Inspection & { error?: string };
      if (!res.ok) {
        setResult(null);
        setFailure(body.error ?? "The zip couldn't be read.");
      } else {
        setResult(body);
        if (body.error) setFailure(body.error);
      }
    } catch {
      setFailure("The upload didn't reach the server. Try again.");
    } finally {
      setBusy(false);
    }
  }, []);

  const choose = async (file: File | undefined) => {
    if (!file) return;
    const data = await file.arrayBuffer();
    setPublished(null);
    setZip({ name: file.name, data });
    setForm((f) => ({ ...f, title: f.title || file.name.replace(/\.zip$/i, "").replace(/[-_]+/g, " ").replace(/\bgerbers?\b/i, "").trim() }));
    void inspect(data, look);
  };

  const trySample = async () => {
    setBusy(true);
    const res = await fetch("/api/pieces/meander/files");
    const data = await res.arrayBuffer();
    const sampleLook = { mask: "Blue", silk: "White", finish: "ENIG" } as const;
    setPublished(null);
    setZip({ name: "meander-gerbers.zip", data });
    setLook(sampleLook);
    setForm((f) => ({ ...f, title: f.title || "Meander, blue" }));
    void inspect(data, sampleLook);
  };

  /** A new mask, silkscreen or finish redraws the board from the same zip. */
  const changeLook = (next: typeof look) => {
    setLook(next);
    if (zip) void inspect(zip.data, next);
  };

  const ready = result?.render && result.missing.length === 0 && form.title.trim() && form.maker.trim() && Number(form.price) > 0;

  const publish = () => {
    if (!result?.render || !ready) return;
    const id = `mine-${Date.now().toString(36)}`;
    const ok = addListing({
      id,
      title: form.title.trim(),
      maker: form.maker.trim(),
      priceUsd: Math.round(Number(form.price) * 100) / 100,
      licence: form.licence,
      mask: look.mask,
      silk: look.silk,
      finish: look.finish,
      widthMm: result.widthMm ?? 100,
      heightMm: result.heightMm ?? 100,
      story: form.story.trim(),
      top: result.render.top,
      bottom: result.render.bottom,
      files: result.checks.filter((c) => c.file).map((c) => c.file!),
      at: new Date().toISOString(),
    });
    setPublished(ok ? id : null);
    if (!ok) setFailure("This browser's storage is full or blocked, so the listing can't be kept.");
  };

  const field = "mt-2 h-11 w-full rounded-xl border border-cream/15 bg-cream/[0.04] px-3 text-[16px] text-cream outline-none focus:border-cream/45";

  return (
    <div className="mt-10 grid gap-10 lg:grid-cols-[1.25fr_1fr]">
      <div>
        <div
          className="wall flex min-h-[460px] flex-col items-center justify-center rounded-3xl border border-dashed border-cream/15 px-6 py-10"
          onDragOver={(e) => e.preventDefault()}
          onDrop={(e) => {
            e.preventDefault();
            void choose(e.dataTransfer.files[0]);
          }}
        >
          {topUrl && result?.widthMm && result.heightMm ? (
            <div style={{ width: `${Math.min(1, result.widthMm / result.heightMm) * 82}%` }}>
              <BoardView
                top={topUrl}
                bottom={bottomUrl}
                widthMm={result.widthMm}
                heightMm={result.heightMm}
                title={form.title || "Your board"}
                controls
              />
            </div>
          ) : (
            <div className="text-center">
              <Upload className="mx-auto size-8 text-cream/60" />
              <p className="mt-4 text-xl text-cream">{busy ? "Reading the files" : "Drop a Gerber zip here"}</p>
              <p className="mt-2 text-[15px] text-cream/65">Gerbers and drill files, as you would send to a fab. Up to 15 MB.</p>
            </div>
          )}
          <div className="mt-8 flex flex-wrap justify-center gap-2">
            <input ref={input} type="file" accept=".zip,application/zip" className="hidden" onChange={(e) => void choose(e.target.files?.[0])} />
            <button type="button" className="market-chip" onClick={() => input.current?.click()}>
              <Upload className="size-4" /> Choose zip
            </button>
            <button type="button" className="market-chip" onClick={() => void trySample()}>
              Try a sample
            </button>
          </div>
          {zip ? <p className="mt-3 text-[14px] text-cream/60">{busy ? `Reading ${zip.name}` : zip.name}</p> : null}
        </div>

        {result ? (
          <div className="mt-8 grid gap-8 sm:grid-cols-2">
            <div>
              <h2 className="text-lg text-cream">Layers</h2>
              <ul className="mt-3 space-y-2 text-[15px]">
                {result.checks.map((c) => (
                  <li key={c.label} className="flex items-start gap-2.5">
                    {c.file ? (
                      <Check className="mt-0.5 size-4 shrink-0 text-cream" />
                    ) : (
                      <X className={`mt-0.5 size-4 shrink-0 ${c.required ? "text-destructive" : "text-cream/40"}`} />
                    )}
                    <span className={c.file ? "text-cream" : c.required ? "text-destructive" : "text-cream/55"}>
                      {c.label}
                      {c.file ? <span className="block font-mono text-[14px] text-cream/55">{c.file}</span> : c.required ? <span className="block">Needed by the fab</span> : null}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
            <div>
              <h2 className="text-lg text-cream">Board</h2>
              <p className="mt-3 text-[15px] text-cream/80">
                {result.widthMm && result.heightMm ? `${result.widthMm} × ${result.heightMm} mm, measured from the outline` : "Size unknown"}
              </p>
              <label className="mt-5 block text-[15px] text-cream/75">
                Solder mask
                <select className={field} value={look.mask} onChange={(e) => changeLook({ ...look, mask: e.target.value as MaskColor })}>
                  {MASKS.map((m) => (
                    <option key={m}>{m}</option>
                  ))}
                </select>
              </label>
              <label className="mt-4 block text-[15px] text-cream/75">
                Silkscreen
                <select className={field} value={look.silk} onChange={(e) => changeLook({ ...look, silk: e.target.value as SilkColor })}>
                  {SILKS.map((m) => (
                    <option key={m}>{m}</option>
                  ))}
                </select>
              </label>
              <label className="mt-4 block text-[15px] text-cream/75">
                Finish
                <select className={field} value={look.finish} onChange={(e) => changeLook({ ...look, finish: e.target.value as Finish })}>
                  {FINISHES.map((f) => (
                    <option key={f.value} value={f.value}>
                      {f.label}
                    </option>
                  ))}
                </select>
              </label>
            </div>
          </div>
        ) : null}
        {failure ? <p className="mt-6 text-[15px] text-destructive">{failure}</p> : null}
      </div>

      <div>
        <h2 className="font-serif text-3xl text-cream">Listing</h2>
        <label className="mt-6 block text-[15px] text-cream/75">
          Title
          <input className={field} value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} />
        </label>
        <label className="mt-4 block text-[15px] text-cream/75">
          Maker name
          <input className={field} value={form.maker} onChange={(e) => setForm({ ...form, maker: e.target.value })} />
        </label>
        <label className="mt-4 block text-[15px] text-cream/75">
          Price for the files, US dollars
          <input className={field} inputMode="decimal" value={form.price} onChange={(e) => setForm({ ...form, price: e.target.value.replace(/[^\d.]/g, "") })} />
        </label>
        <fieldset className="mt-5">
          <legend className="text-[15px] text-cream/75">Licence</legend>
          <div className="mt-2 space-y-2">
            {LICENCE_OPTIONS.map((o) => (
              <label
                key={o.value}
                className={`flex cursor-pointer gap-3 rounded-xl border px-4 py-3 ${form.licence === o.value ? "border-cream/45 bg-cream/[0.06]" : "border-cream/12"}`}
              >
                <input type="radio" name="licence" className="mt-1 accent-[#f3ecdf]" checked={form.licence === o.value} onChange={() => setForm({ ...form, licence: o.value })} />
                <span>
                  <span className="block text-[15px] text-cream">{o.label}</span>
                  <span className="block text-[14px] text-cream/65">{o.detail}</span>
                </span>
              </label>
            ))}
          </div>
        </fieldset>
        <label className="mt-5 block text-[15px] text-cream/75">
          About the piece
          <textarea
            className={`${field} h-28 py-2`}
            value={form.story}
            onChange={(e) => setForm({ ...form, story: e.target.value })}
            placeholder="What it is, and how the copper, mask and gold are used."
          />
        </label>
        <button
          type="button"
          disabled={!ready}
          onClick={publish}
          className="mt-6 h-12 w-full rounded-full bg-cream text-[16px] font-medium text-ink transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-35"
        >
          Publish listing
        </button>
        {!result ? <p className="mt-3 text-[15px] text-cream/65">Add a zip first.</p> : result.missing.length ? <p className="mt-3 text-[15px] text-destructive">Missing: {result.missing.join(", ")}.</p> : null}
        {published ? (
          <p className="mt-4 text-[15px] text-cream">
            Listed in this browser.{" "}
            <Link href="/pieces" className="underline underline-offset-4">
              See it in Pieces
            </Link>
          </p>
        ) : null}
      </div>
    </div>
  );
}
