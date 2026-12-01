"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { BoardStage } from "@/components/board-stage";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { buildBom, ledCount } from "@/lib/bom";
import { TTC } from "@/lib/boards";
import { loadDesign } from "@/lib/storage";
import type { Design } from "@/lib/types";

export function OrderFlow() {
  const [design, setDesign] = useState<Design | null>(null);
  const [ready, setReady] = useState(false);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [city, setCity] = useState("");
  const [reference, setReference] = useState<string | null>(null);

  useEffect(() => {
    setDesign(loadDesign() ?? structuredClone(TTC));
    setReady(true);
  }, []);

  if (!ready || !design) {
    return <p className="text-cream/60">Reading the board on the bench…</p>;
  }

  const bom = buildBom(design);
  const total = bom.partsTotalUsd + bom.fabEstimateUsd;

  return (
    <div className="grid items-start gap-8 lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)]">
      <div className="rounded-2xl border border-copper/15 bg-[#10140f] p-4">
        <BoardStage design={design} className="h-auto w-full" />
        <p className="mt-3 text-sm text-cream/60">
          {design.title} · {ledCount(design)} lamps · {design.widthMm}×{design.heightMm} mm
        </p>
        <Link href="/studio" className="mt-2 inline-block text-sm text-copper hover:underline">
          Back to the studio
        </Link>
      </div>
      <form
        className="space-y-4"
        onSubmit={(event) => {
          event.preventDefault();
          const stamp = Math.floor(1000 + (Date.now() % 9000));
          setReference(`PH-DEMO-${stamp}`);
        }}
      >
        <div className="rounded-2xl border border-copper/20 bg-white/4 p-4">
          <p className="text-[11px] tracking-[0.16em] text-copper uppercase">Demo quote</p>
          <p className="mt-2 font-serif text-4xl">${total.toFixed(0)}</p>
          <p className="mt-1 text-sm text-cream/65">
            ${bom.partsTotalUsd.toFixed(2)} in estimated parts and ${bom.fabEstimateUsd} as a
            rough fab number for this outline. Not a quote from a factory. Lead time is not
            scheduled.
          </p>
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="name">Name</Label>
          <Input id="name" value={name} onChange={(event) => setName(event.target.value)} required className="h-10" />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="email">Email</Label>
          <Input
            id="email"
            type="email"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            required
            className="h-10"
          />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="city">Ship-to city</Label>
          <Input id="city" value={city} onChange={(event) => setCity(event.target.value)} className="h-10" />
        </div>
        <Button type="submit" className="h-11 px-5">
          Request a demo quote
        </Button>
        <p className="text-xs leading-relaxed text-cream/50">
          This form does not charge a card, talk to a fab, or store the address anywhere but
          this page. {name || email || city ? "What you typed stays in the browser." : ""}
        </p>
      </form>
      <Dialog open={reference != null} onOpenChange={(open) => !open && setReference(null)}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="font-serif text-2xl">Quote {reference}</DialogTitle>
            <DialogDescription>
              No payment was taken. Nothing will be fabricated or shipped. The number is so the
              demo has a receipt to look at.
            </DialogDescription>
          </DialogHeader>
          <p className="text-sm text-cream/70">
            {design.title} for {name || "you"}
            {city ? ` in ${city}` : ""}. Estimated total ${total.toFixed(0)}, labelled as an
            estimate on purpose.
          </p>
        </DialogContent>
      </Dialog>
    </div>
  );
}
