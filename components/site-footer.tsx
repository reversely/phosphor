import Link from "next/link";

export function SiteFooter() {
  return (
    <footer className="mt-auto border-t border-copper/15 px-4 py-8 text-sm text-cream/55 sm:px-6">
      <div className="mx-auto flex max-w-[1440px] flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="font-serif text-base text-cream">Phosphor</p>
          <p className="mt-1 max-w-xl leading-relaxed">
            A sample studio for live LED circuit-board art. Not affiliated with Traintrackr, the TTC,
            Espressif, or the manufacturers named in the estimates.
          </p>
        </div>
        <div className="flex gap-4">
          <Link href="/how-it-works" className="hover:text-cream">
            Sources
          </Link>
          <Link href="/agents" className="hover:text-cream">
            API
          </Link>
          <a href="/llms.txt" className="hover:text-cream">
            llms.txt
          </a>
        </div>
      </div>
    </footer>
  );
}
