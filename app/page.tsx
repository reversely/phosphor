import Link from "next/link";
import { BoardView } from "@/components/market/board-view";
import { PieceCard } from "@/components/market/piece-card";
import { allSummaries } from "@/lib/market/catalog";
import { getPiece } from "@/lib/market/pieces";

/** A close crop of a real render: centre image point (ux, uy), magnified `zoom` times across the tile. */
function crop(id: string, ux: number, uy: number, zoom: number) {
  const p = getPiece(id)!;
  const zx = zoom;
  const zy = zoom * (p.heightMm / p.widthMm);
  const px = ((ux * zx - 0.5) / (zx - 1)) * 100;
  const py = ((uy * zy - 0.5) / (zy - 1)) * 100;
  return {
    backgroundImage: `url(/api/pieces/${id}/render/top)`,
    backgroundSize: `${zx * 100}% auto`,
    backgroundPosition: `${px}% ${py}%`,
    backgroundRepeat: "no-repeat",
  };
}

const MATERIALS = [
  { name: "Gold", text: "Copper left open in the solder mask and plated with ENIG, a thin layer of nickel and gold.", crop: crop("selene", 0.64, 0.33, 4.5) },
  { name: "Raised copper", text: "Copper kept under the mask. It stands slightly proud and changes the mask's colour.", crop: crop("tidewater", 0.63, 0.52, 5) },
  { name: "Bare substrate", text: "Mask opened where there's no copper, showing the pale fibreglass of the board itself.", crop: crop("sediment", 0.6, 0.46, 7) },
  { name: "Silkscreen", text: "Ink printed on top of the mask, fine enough for lettering and star fields.", crop: crop("selene", 0.5, 0.9, 3.2) },
  { name: "Drilled holes", text: "Plated through the board with gold rings on both sides, so light passes through.", crop: crop("meander", 0.5, 0.5, 5) },
];

export default function HomePage() {
  const pieces = allSummaries();
  const hero = getPiece("tidewater")!;
  const second = getPiece("selene")!;
  return (
    <main className="overflow-x-clip">
      <section className="mx-auto grid w-full max-w-6xl items-center gap-12 px-4 pt-14 pb-10 sm:px-6 lg:grid-cols-[1fr_1.1fr] lg:pt-20">
        <div>
          <h1 className="font-serif text-6xl leading-[0.98] tracking-tight text-cream sm:text-7xl">Circuit boards, made as art.</h1>
          <p className="mt-6 max-w-md text-xl leading-relaxed text-cream/80">
            Makers sell the files. You send them to PCBWay, and the board is made and shipped to you.
          </p>
          <div className="mt-9 flex flex-wrap gap-3">
            <Link href="/pieces" className="flex h-12 items-center rounded-full bg-cream px-6 text-[16px] font-medium text-ink transition-opacity hover:opacity-90">
              Browse pieces
            </Link>
            <Link href="/sell" className="flex h-12 items-center rounded-full border border-cream/25 px-6 text-[16px] text-cream transition-colors hover:bg-cream/5">
              Sell your work
            </Link>
          </div>
        </div>
        <div className="relative mx-auto aspect-square w-full max-w-[560px]">
          <div className="absolute top-[6%] left-[0%] w-[42%] -rotate-[9deg] opacity-90">
            <Link href={`/pieces/${second.id}`} aria-label={second.title}>
              <BoardView top={`/api/pieces/${second.id}/render/top`} widthMm={second.widthMm} heightMm={second.heightMm} title={second.title} float priority />
            </Link>
          </div>
          <div className="absolute right-[2%] bottom-[4%] w-[74%]">
            <Link href={`/pieces/${hero.id}`} aria-label={hero.title}>
              <BoardView top={`/api/pieces/${hero.id}/render/top`} widthMm={hero.widthMm} heightMm={hero.heightMm} title={hero.title} float priority />
            </Link>
          </div>
        </div>
      </section>

      <section className="mx-auto w-full max-w-6xl px-4 pt-16 sm:px-6">
        <ol className="grid gap-8 border-t border-cream/10 pt-10 sm:grid-cols-3">
          {[
            ["Choose a piece", "Every picture is drawn from the files you get, so the board you see is the board you'll have."],
            ["Buy the files", "A zip of Gerber and drill files, with the exact PCBWay settings for mask, silkscreen and finish."],
            ["Order from PCBWay", "Upload the zip, set the options and pay PCBWay for the boards. Five is the minimum order."],
          ].map(([title, text], i) => (
            <li key={title}>
              <p className="font-serif text-5xl text-cream/35">{i + 1}</p>
              <h2 className="mt-3 text-xl text-cream">{title}</h2>
              <p className="mt-2 text-[16px] leading-relaxed text-cream/75">{text}</p>
            </li>
          ))}
        </ol>
      </section>

      <section className="mx-auto w-full max-w-6xl px-4 pt-24 sm:px-6">
        <div className="flex items-end justify-between gap-6">
          <h2 className="font-serif text-4xl text-cream">Pieces</h2>
          <Link href="/pieces" className="text-[16px] text-cream/75 hover:text-cream">
            See all {pieces.length}
          </Link>
        </div>
        <div className="mt-10 grid gap-x-10 gap-y-14 sm:grid-cols-2 lg:grid-cols-3">
          {pieces.slice(0, 6).map((p) => (
            <PieceCard key={p.id} piece={p} />
          ))}
        </div>
      </section>

      <section className="mx-auto w-full max-w-6xl px-4 pt-28 sm:px-6">
        <h2 className="max-w-2xl font-serif text-4xl leading-tight text-cream">Five materials, and nothing else</h2>
        <p className="mt-4 max-w-2xl text-[17px] leading-relaxed text-cream/75">
          A circuit board has no paint. Every colour on these pieces is one of five things a board house already makes. Close crops from the pieces above:
        </p>
        <div className="mt-10 grid gap-8 sm:grid-cols-2 lg:grid-cols-5">
          {MATERIALS.map((m) => (
            <div key={m.name}>
              <div className="aspect-square rounded-2xl border border-cream/10 bg-[#0d0d0c]" style={m.crop} role="img" aria-label={`${m.name}, close up`} />
              <h3 className="mt-4 text-lg text-cream">{m.name}</h3>
              <p className="mt-1.5 text-[15px] leading-relaxed text-cream/70">{m.text}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="mx-auto w-full max-w-6xl px-4 pt-28 sm:px-6">
        <div className="wall grid items-center gap-8 rounded-3xl px-8 py-14 sm:px-14 lg:grid-cols-[1.2fr_1fr]">
          <div>
            <h2 className="font-serif text-4xl text-cream">Make PCB art?</h2>
            <p className="mt-4 max-w-lg text-[17px] leading-relaxed text-cream/80">
              Upload your Gerber zip. Phosphor checks the layers a fab needs, draws the finished board in your mask colour, and lists the files for sale.
            </p>
          </div>
          <div className="lg:text-right">
            <Link href="/sell" className="inline-flex h-12 items-center rounded-full bg-cream px-6 text-[16px] font-medium text-ink transition-opacity hover:opacity-90">
              Start selling
            </Link>
          </div>
        </div>
      </section>
    </main>
  );
}
