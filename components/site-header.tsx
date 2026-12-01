"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "cn";

const links = [
  { href: "/studio", label: "Studio" },
  { href: "/gallery", label: "Gallery" },
  { href: "/how-it-works", label: "How it works" },
  { href: "/agents", label: "For agents" },
];

export function SiteHeader() {
  const pathname = usePathname();
  return (
    <header className="sticky top-0 z-40 border-b border-copper/15 bg-[#090b09]/85 backdrop-blur-md">
      <div className="mx-auto flex h-14 max-w-[1440px] items-center gap-4 px-4 sm:px-6">
        <Link href="/" className="flex items-center gap-2 text-cream">
          <span className="relative grid size-5 place-items-center">
            <span className="absolute size-5 rounded-full bg-[#f5c518]/30 blur-[3px]" />
            <span className="size-2 rounded-full bg-[#f5c518]" />
          </span>
          <span className="font-serif text-lg tracking-tight">Phosphor</span>
        </Link>
        <nav className="ml-auto flex items-center gap-1 text-sm text-cream/75">
          {links.map((link) => {
            const active = pathname === link.href;
            return (
              <Link
                key={link.href}
                href={link.href}
                className={cn(
                  "rounded-full px-2.5 py-1 transition-colors hover:text-cream sm:px-3",
                  active && "bg-white/8 text-cream",
                )}
              >
                {link.label}
              </Link>
            );
          })}
          <Link
            href="/order"
            className="ml-1 rounded-full bg-copper px-3 py-1 text-[#1a1208] hover:bg-[#f0c57d]"
          >
            Order
          </Link>
        </nav>
      </div>
    </header>
  );
}
