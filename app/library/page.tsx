import type { Metadata } from "next";
import { LibraryView } from "@/components/market/library-view";

export const metadata: Metadata = { title: "Library" };

export default function LibraryPage() {
  return (
    <main className="mx-auto w-full max-w-6xl px-4 pt-12 sm:px-6">
      <h1 className="font-serif text-5xl text-cream">Library</h1>
      <p className="mt-3 text-[17px] text-cream/75">Files you bought and pieces you listed, kept in this browser.</p>
      <LibraryView />
    </main>
  );
}
