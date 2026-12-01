import type { Metadata } from "next";
import { SellStudio } from "@/components/market/sell-studio";

export const metadata: Metadata = {
  title: "Sell",
  description: "List PCB art: upload a Gerber zip, check the layers, see the finished board and set a price.",
};

export default function SellPage() {
  return (
    <main className="mx-auto w-full max-w-6xl px-4 pt-12 sm:px-6">
      <h1 className="font-serif text-5xl text-cream">Sell your work</h1>
      <p className="mt-3 max-w-2xl text-[17px] text-cream/75">
        Upload the zip you would send to a fab. Phosphor finds each layer, checks the ones PCBWay needs, and draws the finished board.
        Buyers see that picture and get your files.
      </p>
      <SellStudio />
    </main>
  );
}
