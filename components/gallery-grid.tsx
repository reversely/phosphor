"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { BoardStage } from "@/components/board-stage";
import { loadPublished } from "@/lib/storage";
import type { Design } from "@/lib/types";

export function GalleryGrid({ designs }: { designs: Design[] }) {
  const [mine, setMine] = useState<Design[]>([]);
  useEffect(() => {
    setMine(loadPublished());
  }, []);

  return (
    <div className="space-y-12">
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {designs.map((design) => (
          <Card key={design.id} design={design} badge="Sample" />
        ))}
      </div>
      <section>
        <h2 className="font-serif text-2xl">Saved on this device</h2>
        <p className="mt-1 max-w-xl text-sm text-cream/60">
          Publish from the studio stays in this browser. It is not a shop and nobody else can buy it.
        </p>
        {mine.length === 0 ? (
          <p className="mt-4 rounded-2xl border border-dashed border-copper/25 px-4 py-8 text-sm text-cream/50">
            Nothing saved yet. Open a board and choose “Save to gallery”.
          </p>
        ) : (
          <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {mine.map((design) => (
              <Card key={design.id} design={design} badge="This browser" />
            ))}
          </div>
        )}
      </section>
    </div>
  );
}

function Card({ design, badge }: { design: Design; badge: string }) {
  return (
    <Link
      href={`/studio?design=${design.id}`}
      className="rounded-2xl border border-copper/15 bg-[#10130f] p-3 hover:border-copper/45"
    >
      <div className="aspect-[4/3] overflow-hidden rounded-xl bg-black/30">
        <BoardStage design={design} className="h-full w-full" />
      </div>
      <div className="mt-3 flex items-baseline justify-between gap-3">
        <p className="font-serif text-xl">{design.title}</p>
        <span className="text-[10px] tracking-widest text-copper uppercase">{badge}</span>
      </div>
      <p className="mt-1 text-sm text-cream/60">{design.tagline}</p>
    </Link>
  );
}
