import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { BoardView } from "@/components/market/board-view";
import { BuyPanel } from "@/components/market/buy-panel";
import { fitWidth, PieceCard } from "@/components/market/piece-card";
import { allSummaries, pieceFacts, summary } from "@/lib/market/catalog";
import { getPiece, PIECES } from "@/lib/market/pieces";

export function generateStaticParams() {
  return PIECES.map((p) => ({ id: p.id }));
}

export async function generateMetadata({ params }: PageProps<"/pieces/[id]">): Promise<Metadata> {
  const { id } = await params;
  const piece = getPiece(id);
  return piece ? { title: piece.title, description: piece.line } : {};
}

const kb = (bytes: number) => (bytes < 1024 ? "under 1 KB" : `${Math.round(bytes / 1024)} KB`);

/**
 * Allowed to block: unknown ids must get a real 404, and Cache Components has no dynamicParams.
 * All real pieces are prerendered by generateStaticParams, so navigating to them stays fast.
 */
export const instant = false;

export default async function PiecePage({ params }: PageProps<"/pieces/[id]">) {
  const { id } = await params;
  const found = getPiece(id);
  if (!found) notFound();
  const piece = summary(found);
  const facts = (await pieceFacts(id))!;
  const holes = [
    facts.platedHoles ? `${facts.platedHoles} plated` : null,
    facts.unplatedHoles ? `${facts.unplatedHoles} unplated for mounting` : null,
  ].filter(Boolean);
  const specs: [string, string][] = [
    ["Size", `${piece.widthMm} × ${piece.heightMm} mm${piece.shape === "round" ? ", round" : ""}`],
    ["Layers", "2 copper layers on 1.6 mm FR-4"],
    ["Solder mask", piece.mask],
    ["Silkscreen", piece.silk],
    ["Finish", piece.finish === "ENIG" ? "ENIG, immersion gold" : piece.finish],
    ["Holes", holes.length ? holes.join(", ") : "None"],
  ];
  const others = allSummaries().filter((p) => p.id !== id);
  const more = [...others.filter((p) => p.maker.id === piece.maker.id), ...others.filter((p) => p.maker.id !== piece.maker.id)].slice(0, 3);

  return (
    <main className="mx-auto w-full max-w-6xl px-4 pt-8 sm:px-6 sm:pt-12">
      <Link href="/pieces" className="text-[15px] text-cream/65 hover:text-cream">
        All pieces
      </Link>
      <div className="mt-6 grid gap-10 lg:grid-cols-[1.35fr_1fr] lg:gap-14">
        <div className="wall flex min-h-[420px] items-center justify-center rounded-3xl px-6 py-12 sm:px-12">
          <div style={{ width: fitWidth(piece.widthMm, piece.heightMm, 1, 0.86) }}>
            <BoardView
              top={`/api/pieces/${id}/render/top`}
              bottom={`/api/pieces/${id}/render/bottom`}
              widthMm={piece.widthMm}
              heightMm={piece.heightMm}
              title={piece.title}
              controls
              priority
            />
          </div>
        </div>
        <div>
          <h1 className="font-serif text-5xl leading-[1.05] text-cream">{piece.title}</h1>
          <p className="mt-3 text-[17px] text-cream/75">
            by <span className="text-cream">{piece.maker.name}</span>, {piece.maker.city}
          </p>
          <p className="mt-6 text-xl leading-relaxed text-cream/90">{piece.line}</p>
          <div className="mt-8">
            <BuyPanel
              id={id}
              title={piece.title}
              maker={piece.maker.name}
              priceUsd={piece.priceUsd}
              licence={facts.licence}
              zipKb={Math.round(facts.zipBytes / 1024)}
            />
          </div>
          <dl className="mt-8 divide-y divide-cream/10 border-y border-cream/10 text-[15px]">
            {specs.map(([k, v]) => (
              <div key={k} className="flex justify-between gap-6 py-3">
                <dt className="text-cream/65">{k}</dt>
                <dd className="text-right text-cream">{v}</dd>
              </div>
            ))}
          </dl>
        </div>
      </div>

      <section className="mt-20 grid gap-12 lg:grid-cols-2">
        <div>
          <h2 className="font-serif text-3xl text-cream">The piece</h2>
          <p className="mt-4 text-[17px] leading-relaxed text-cream/85">{piece.story}</p>
          <ul className="mt-6 space-y-2 text-[15px] text-cream/80">
            {piece.technique.map((t) => (
              <li key={t} className="flex gap-3">
                <span aria-hidden className="mt-2 size-1.5 shrink-0 rounded-full bg-cream/50" />
                {t}
              </li>
            ))}
          </ul>
          <p className="mt-8 text-[15px] text-cream/65">{piece.maker.bio}</p>
        </div>
        <div>
          <h2 className="font-serif text-3xl text-cream">In the zip</h2>
          <p className="mt-4 text-[15px] text-cream/75">
            RS-274X Gerbers and Excellon drill files, the formats PCBWay asks for. The pictures on this page are drawn from these same files.
          </p>
          <table className="mt-5 w-full text-[15px]">
            <tbody className="divide-y divide-cream/10">
              {facts.files.map((f) => (
                <tr key={f.name}>
                  <td className="py-2.5 pr-4 font-mono text-[14px] text-cream">{f.name}</td>
                  <td className="py-2.5 pr-4 text-cream/75">{f.layer}</td>
                  <td className="py-2.5 text-right text-cream/65">{f.bytes ? kb(f.bytes) : ""}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section className="mt-20">
        <h2 className="font-serif text-3xl text-cream">Order from PCBWay</h2>
        <p className="mt-4 max-w-2xl text-[17px] text-cream/80">
          Upload the zip on PCBWay&apos;s PCB instant quote page, then set these options. Names match PCBWay&apos;s form.
        </p>
        <div className="mt-6 overflow-hidden rounded-2xl border border-cream/12">
          <table className="w-full text-[15px]">
            <tbody className="divide-y divide-cream/10">
              {facts.order.map((s) => (
                <tr key={s.field}>
                  <td className="w-1/3 py-3 pl-5 pr-4 text-cream/70">{s.field}</td>
                  <td className="py-3 pr-5 text-cream">
                    {s.value}
                    {s.note ? <span className="ml-3 text-cream/65">{s.note}</span> : null}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <Link href="/ordering" className="mt-5 inline-block text-[15px] text-cream/80 underline underline-offset-4 hover:text-cream">
          Step-by-step ordering guide
        </Link>
      </section>

      <section className="mt-24">
        <h2 className="font-serif text-3xl text-cream">More pieces</h2>
        <div className="mt-8 grid gap-10 sm:grid-cols-2 lg:grid-cols-3">
          {more.map((p) => (
            <PieceCard key={p.id} piece={p} />
          ))}
        </div>
      </section>
    </main>
  );
}
