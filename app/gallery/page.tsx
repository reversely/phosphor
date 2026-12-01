import { GalleryGrid } from "@/components/gallery-grid";
import { samples } from "@/lib/boards";

export const metadata = { title: "Gallery" };

export default function GalleryPage() {
  return (
    <main className="mx-auto w-full max-w-6xl flex-1 px-5 py-12">
      <p className="text-[11px] tracking-[0.18em] text-copper uppercase">Sample designs</p>
      <h1 className="mt-2 max-w-2xl font-serif text-5xl tracking-tight">Boards to remix</h1>
      <p className="mt-3 max-w-xl text-cream/65">
        Toronto first, then a weather map, a desk, a night bird, and a few other city schematics.
        None of these are official transit maps, and none of them are for sale.
      </p>
      <div className="mt-8">
        <GalleryGrid designs={samples} />
      </div>
    </main>
  );
}
