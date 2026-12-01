"use client";

import { Download } from "lucide-react";
import Link from "next/link";
import { removeListing, useListings, usePurchases } from "@/lib/market/storage";
import { ListingBoard } from "./shop-grid";

export function LibraryView() {
  const purchases = usePurchases();
  const listings = useListings();
  return (
    <>
      <section className="mt-10">
        <h2 className="font-serif text-3xl text-cream">Bought</h2>
        {purchases.length === 0 ? (
          <p className="mt-4 text-[17px] text-cream/75">
            Nothing yet.{" "}
            <Link href="/pieces" className="underline underline-offset-4 hover:text-cream">
              Browse pieces
            </Link>
          </p>
        ) : (
          <ul className="mt-6 divide-y divide-cream/10 border-y border-cream/10">
            {purchases.map((p) => (
              <li key={p.id} className="flex flex-wrap items-center gap-x-6 gap-y-3 py-5">
                <div className="w-24 shrink-0">
                  {/* eslint-disable-next-line @next/next/no-img-element -- vector render thumbnail */}
                  <img src={`/api/pieces/${p.id}/render/top`} alt="" className="w-full" />
                </div>
                <div className="min-w-48 flex-1">
                  <Link href={`/pieces/${p.id}`} className="font-serif text-xl text-cream hover:underline">
                    {p.title}
                  </Link>
                  <p className="text-[15px] text-cream/65">
                    {p.maker}, ${p.priceUsd}, reference {p.reference}
                  </p>
                </div>
                <a href={`/api/pieces/${p.id}/files`} className="market-chip">
                  <Download className="size-4" /> Download files
                </a>
              </li>
            ))}
          </ul>
        )}
        {purchases.length > 0 ? (
          <p className="mt-4 text-[15px] text-cream/75">
            Next:{" "}
            <Link href="/ordering" className="underline underline-offset-4 hover:text-cream">
              order the boards from PCBWay
            </Link>
          </p>
        ) : null}
      </section>

      <section className="mt-16">
        <h2 className="font-serif text-3xl text-cream">Your listings</h2>
        {listings.length === 0 ? (
          <p className="mt-4 text-[17px] text-cream/75">
            None yet.{" "}
            <Link href="/sell" className="underline underline-offset-4 hover:text-cream">
              List a piece
            </Link>
          </p>
        ) : (
          <div className="mt-6 grid gap-10 sm:grid-cols-2 lg:grid-cols-3">
            {listings.map((l) => (
              <div key={l.id}>
                <div className="wall flex aspect-[4/3] items-center justify-center rounded-2xl">
                  <div style={{ width: `${Math.min(1, l.widthMm / l.heightMm / (4 / 3)) * 78}%` }}>
                    <ListingBoard listing={l} />
                  </div>
                </div>
                <div className="mt-4 flex items-start justify-between gap-4">
                  <div>
                    <p className="font-serif text-xl text-cream">{l.title}</p>
                    <p className="text-[15px] text-cream/65">
                      {l.maker}, ${l.priceUsd}, {l.mask} mask
                    </p>
                  </div>
                  <button type="button" className="text-[15px] text-cream/65 hover:text-cream" onClick={() => removeListing(l.id)}>
                    Remove
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </>
  );
}
