"use client";

import type { RankEntry } from "@/lib/snake/engine";
import { SNAKE_COLORS } from "@/lib/snake/colors";

type Props = {
  ranking: RankEntry[];
  winnerId: string | null;
  nameOf: (id: string) => string;
  colorIndexOf: (id: string) => number;
  canReplay: boolean;
  onReplay: () => void;
  onLobby: () => void;
};

const MEDALS = ["🥇", "🥈", "🥉"];

export default function SnakeResults({ ranking, winnerId, nameOf, colorIndexOf, canReplay, onReplay, onLobby }: Props) {
  const winnerName = winnerId ? nameOf(winnerId) : null;

  return (
    <div className="absolute inset-0 z-20 flex items-center justify-center bg-[#07071a]/80 p-6 backdrop-blur-sm animate-fade-in">
      <div className="glass-panel w-full max-w-3xl rounded-3xl bg-[#0b0b22] p-8 sm:p-10">
        <h2
          className="mb-2 text-center text-4xl sm:text-5xl font-black uppercase tracking-widest text-white"
          style={{ fontFamily: "var(--font-orbitron)" }}
        >
          {winnerName ? "¡Victoria!" : "¡Empate!"}
        </h2>
        <p className="mb-8 text-center text-2xl text-gray-300">
          {winnerName ? (
            <>
              Ganó <strong className="text-green-400">{winnerName}</strong>
            </>
          ) : (
            "Nadie sobrevivió"
          )}
        </p>

        <ol className="mb-8 space-y-3">
          {ranking.map((r) => {
            const color = SNAKE_COLORS[colorIndexOf(r.id)] ?? SNAKE_COLORS[0];
            return (
              <li key={r.id} className="flex items-center gap-4 rounded-2xl border border-[#202040] bg-[#0a0a20] px-5 py-3">
                <span className="w-12 text-center text-2xl font-black text-gray-400">
                  {MEDALS[r.place - 1] ?? `${r.place}º`}
                </span>
                <span className="h-6 w-6 shrink-0 rounded-md" style={{ background: color.hex }} aria-hidden />
                <span className="flex-1 truncate text-2xl font-bold text-white">{nameOf(r.id)}</span>
                <span className="text-2xl font-black text-yellow-300" style={{ fontFamily: "var(--font-orbitron)" }}>
                  {r.score} pts
                </span>
              </li>
            );
          })}
        </ol>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <button
            type="button"
            onClick={onReplay}
            disabled={!canReplay}
            className={`btn-press rounded-2xl py-5 text-xl font-black uppercase tracking-widest transition ${
              canReplay ? "bg-green-600 text-white hover:bg-green-500 glow-green" : "cursor-not-allowed bg-[#0a0a1a] text-gray-600"
            }`}
            style={{ fontFamily: "var(--font-orbitron)" }}
          >
            ↺ Jugar de nuevo
          </button>
          <button
            type="button"
            onClick={onLobby}
            className="btn-press rounded-2xl border-2 border-[#2a2a5a] py-5 text-xl font-black uppercase tracking-widest text-gray-300 transition hover:border-[#4a4a8a]"
            style={{ fontFamily: "var(--font-orbitron)" }}
          >
            Volver al lobby
          </button>
        </div>
        {!canReplay && <p className="mt-3 text-center text-gray-500">Se necesitan al menos 2 jugadores conectados.</p>}
      </div>
    </div>
  );
}
