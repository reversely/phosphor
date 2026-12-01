import Link from "next/link";
import type { PieceSummary } from "@/lib/market/catalog";
import { BoardView } from "./board-view";

/** Width, as a share of a 4:3 frame, that fits a board of this shape with room around it. */
export function fitWidth(widthMm: number, heightMm: number, frame = 4 / 3, fill = 0.78) {
  const aspect = widthMm / heightMm;
  return `${Math.min(1, aspect / frame) * fill * 100}%`;
}

export function PieceCard({ piece, priority = false }: { piece: PieceSummary; priority?: boolean }) {
  return (
    <Link href={`/pieces/${piece.id}`} className="group block">
      <div className="wall flex aspect-[4/3] items-center justify-center rounded-2xl transition-transform duration-500 group-hover:-translate-y-1">
        <div style={{ width: fitWidth(piece.widthMm, piece.heightMm) }}>
          <BoardView
            top={`/api/pieces/${piece.id}/render/top`}
            widthMm={piece.widthMm}
            heightMm={piece.heightMm}
            title={piece.title}
            priority={priority}
          />
        </div>
      </div>
      <div className="mt-4 flex items-start justify-between gap-4">
        <div>
          <p className="font-serif text-xl text-cream">{piece.title}</p>
          <p className="mt-0.5 text-[15px] text-cream/65">{piece.maker.name}</p>
        </div>
        <p className="text-lg text-cream">${piece.priceUsd}</p>
      </div>
    </Link>
  );
}
