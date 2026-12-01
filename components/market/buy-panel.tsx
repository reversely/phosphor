"use client";

import { Check, Download } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { addPurchase, usePurchases } from "@/lib/market/storage";

interface Props {
  id: string;
  title: string;
  maker: string;
  priceUsd: number;
  licence: { label: string; detail: string };
  zipKb: number;
}

export function BuyPanel({ id, title, maker, priceUsd, licence, zipKb }: Props) {
  const owned = usePurchases().find((p) => p.id === id);
  const [confirming, setConfirming] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const buy = () => {
    const reference = `PH-${Date.now().toString(36).toUpperCase()}`;
    const ok = addPurchase({ id, title, maker, priceUsd, at: new Date().toISOString(), reference });
    if (!ok) setError("This browser blocked storage, so the purchase can't be kept. The download below still works.");
    setConfirming(false);
  };

  return (
    <div className="rounded-2xl border border-cream/12 bg-cream/[0.03] p-6">
      <div className="flex items-baseline justify-between">
        <p className="text-4xl text-cream">${priceUsd}</p>
        <p className="text-[15px] text-cream/65">Files only</p>
      </div>
      <p className="mt-3 text-[15px] text-cream/75">
        <span className="text-cream">{licence.label}.</span> {licence.detail}
      </p>

      {owned || error ? (
        <div className="mt-6 space-y-3">
          {owned ? (
            <p className="flex items-center gap-2 text-[15px] text-cream">
              <Check className="size-4" /> In your library, reference {owned.reference}
            </p>
          ) : (
            <p className="text-[15px] text-cream/80">{error}</p>
          )}
          <a
            href={`/api/pieces/${id}/files`}
            className="flex h-12 items-center justify-center gap-2 rounded-full bg-cream text-[16px] font-medium text-ink transition-opacity hover:opacity-90"
          >
            <Download className="size-4" /> Download files, {zipKb} KB zip
          </a>
          <Link href="/ordering" className="block text-center text-[15px] text-cream/75 underline-offset-4 hover:text-cream hover:underline">
            How to order from PCBWay
          </Link>
        </div>
      ) : confirming ? (
        <div className="mt-6 space-y-3">
          <p className="text-[15px] text-cream/80">Demo checkout. No card is charged and nothing is stored outside this browser.</p>
          <button type="button" onClick={buy} className="h-12 w-full rounded-full bg-cream text-[16px] font-medium text-ink transition-opacity hover:opacity-90">
            Confirm purchase
          </button>
          <button type="button" onClick={() => setConfirming(false)} className="h-11 w-full rounded-full text-[15px] text-cream/75 hover:text-cream">
            Cancel
          </button>
        </div>
      ) : (
        <button
          type="button"
          onClick={() => setConfirming(true)}
          className="mt-6 h-12 w-full rounded-full bg-cream text-[16px] font-medium text-ink transition-opacity hover:opacity-90"
        >
          Buy files
        </button>
      )}
    </div>
  );
}
