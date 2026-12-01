import Link from "next/link";

export function MarketFooter() {
  return (
    <footer className="mt-24 border-t border-cream/10">
      <div className="mx-auto grid max-w-6xl gap-8 px-4 py-12 text-[15px] text-cream/70 sm:grid-cols-3 sm:px-6">
        <div>
          <p className="font-serif text-xl text-cream">Phosphor</p>
          <p className="mt-2">Circuit boards made as art. Makers sell the files; PCBWay makes the boards.</p>
        </div>
        <div className="flex flex-col gap-2">
          <Link href="/pieces" className="hover:text-cream">Pieces</Link>
          <Link href="/sell" className="hover:text-cream">Sell your work</Link>
          <Link href="/ordering" className="hover:text-cream">Ordering from PCBWay</Link>
          {/* eslint-disable-next-line @next/next/no-html-link-for-pages -- a JSON endpoint, not a page */}
          <a href="/api/pieces" className="hover:text-cream">Catalog API</a>
        </div>
        <p>
          A sample marketplace. Makers and listings are samples, and checkout takes no payment. The files are real Gerbers. Phosphor isn&apos;t
          affiliated with PCBWay.
        </p>
      </div>
    </footer>
  );
}
