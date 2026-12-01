"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { usePurchases } from "@/lib/market/storage";

const NAV: { href: string; label: string; wide?: boolean }[] = [
  { href: "/pieces", label: "Pieces" },
  { href: "/sell", label: "Sell" },
  { href: "/ordering", label: "Ordering", wide: true },
  { href: "/library", label: "Library" },
];

export function MarketHeader() {
  const path = usePathname();
  const purchases = usePurchases();
  return (
    <header className="sticky top-0 z-40 border-b border-cream/10 bg-[#0a0b09]/85 backdrop-blur">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4 sm:px-6">
        <Link href="/" className="font-serif text-xl tracking-tight text-cream sm:text-2xl">
          Phosphor
        </Link>
        <nav className="flex items-center gap-0.5 text-[15px] sm:gap-1">
          {NAV.map((item) => {
            const active = path === item.href || path.startsWith(`${item.href}/`);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`rounded-full px-2.5 py-2 transition-colors sm:px-3 ${item.wide ? "hidden sm:block" : ""} ${active ? "bg-cream/10 text-cream" : "text-cream/70 hover:text-cream"}`}
              >
                {item.label}
                {item.href === "/library" && purchases.length > 0 ? <span className="ml-1.5 text-cream/60">{purchases.length}</span> : null}
              </Link>
            );
          })}
        </nav>
      </div>
    </header>
  );
}
