import type { Metadata } from "next";
import { ShopGrid } from "@/components/market/shop-grid";
import { allSummaries } from "@/lib/market/catalog";

export const metadata: Metadata = {
  title: "Pieces",
  description: "PCB art by independent makers. Buy the files and have the board made by PCBWay.",
};

export default function PiecesPage() {
  const pieces = allSummaries();
  return (
    <main className="mx-auto w-full max-w-6xl px-4 pt-12 sm:px-6">
      <h1 className="font-serif text-5xl text-cream">Pieces</h1>
      <p className="mt-3 max-w-2xl text-[17px] text-cream/75">
        {pieces.length} boards. Each listing sells the fabrication files. PCBWay makes the board from them, five at a time.
      </p>
      <ShopGrid pieces={pieces} />
    </main>
  );
}
