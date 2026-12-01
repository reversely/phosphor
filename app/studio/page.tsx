import { Suspense } from "react";
import { StudioApp } from "@/components/studio-app";

export const metadata = {
  title: "Studio",
};

export default function StudioPage() {
  return (
    <main className="flex flex-1 flex-col">
      <Suspense fallback={<div className="px-6 py-16 text-cream/60">Setting the board on the bench…</div>}>
        <StudioApp />
      </Suspense>
    </main>
  );
}
