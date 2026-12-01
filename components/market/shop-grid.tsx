"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import type { PieceSummary } from "@/lib/market/catalog";
import { type Listing, useListings } from "@/lib/market/storage";
import { BoardView } from "./board-view";
import { fitWidth, PieceCard } from "./piece-card";
import { useSvgUrl } from "./svg-url";

export function ListingBoard({ listing }: { listing: Listing }) {
  const top = useSvgUrl(listing.top);
  const bottom = useSvgUrl(listing.bottom);
  if (!top) return <div style={{ aspectRatio: `${listing.widthMm} / ${listing.heightMm}` }} />;
  return <BoardView top={top} bottom={bottom} widthMm={listing.widthMm} heightMm={listing.heightMm} title={listing.title} />;
}

export function ShopGrid({ pieces }: { pieces: PieceSummary[] }) {
  const listings = useListings();
  const masks = useMemo(() => [...new Set(pieces.map((p) => p.mask))], [pieces]);
  const [mask, setMask] = useState<string | null>(null);
  const shown = mask ? pieces.filter((p) => p.mask === mask) : pieces;

  return (
    <>
      <div className="mt-8 flex flex-wrap gap-2" role="group" aria-label="Solder mask">
        <button type="button" className="market-chip" aria-pressed={mask === null} onClick={() => setMask(null)}>
          All
        </button>
        {masks.map((m) => (
          <button key={m} type="button" className="market-chip" aria-pressed={mask === m} onClick={() => setMask(m)}>
            {m}
          </button>
        ))}
      </div>

      {listings.length > 0 && mask === null ? (
        <section className="mt-12">
          <h2 className="font-serif text-2xl text-cream">Your listings</h2>
          <p className="mt-1 text-[15px] text-cream/65">Kept in this browser only.</p>
          <div className="mt-6 grid gap-10 sm:grid-cols-2 lg:grid-cols-3">
            {listings.map((l) => (
              <Link key={l.id} href="/library" className="group block">
                <div className="wall flex aspect-[4/3] items-center justify-center rounded-2xl">
                  <div style={{ width: fitWidth(l.widthMm, l.heightMm) }}>
                    <ListingBoard listing={l} />
                  </div>
                </div>
                <div className="mt-4 flex items-start justify-between gap-4">
                  <div>
                    <p className="font-serif text-xl text-cream">{l.title}</p>
                    <p className="mt-0.5 text-[15px] text-cream/65">{l.maker}</p>
                  </div>
                  <p className="text-lg text-cream">${l.priceUsd}</p>
                </div>
              </Link>
            ))}
          </div>
        </section>
      ) : null}

      <div className="mt-12 grid gap-x-10 gap-y-14 sm:grid-cols-2 lg:grid-cols-3">
        {shown.map((p, i) => (
          <PieceCard key={p.id} piece={p} priority={i < 3} />
        ))}
      </div>
    </>
  );
}
