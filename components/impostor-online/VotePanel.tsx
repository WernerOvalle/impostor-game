"use client";

import { useState } from "react";

type Props = {
  players: string[];
  mySeat: number;
  myVote: number | null;
  votedCount: number;
  voterCount: number;
  onVote: (seat: number) => void;
};

export default function VotePanel({ players, mySeat, myVote, votedCount, voterCount, onVote }: Props) {
  const [selected, setSelected] = useState<number | null>(null);

  if (myVote !== null) {
    return (
      <div className="card w-full rounded-3xl p-6 text-center animate-fade-in">
        <p className="text-4xl">🗳️</p>
        <p className="mt-2 text-lg font-bold text-white">
          Votaste por <span className="text-red-400">{players[myVote]}</span>
        </p>
        <p className="mt-3 text-sm uppercase tracking-widest text-gray-400">
          Votaron {votedCount} de {voterCount}
        </p>
        <p className="mt-1 text-xs text-gray-500">Esperando al resto…</p>
      </div>
    );
  }

  return (
    <div className="glass-panel w-full rounded-3xl p-5 animate-slide-up">
      <p className="text-center text-lg font-black uppercase tracking-widest text-white" style={{ fontFamily: "var(--font-orbitron)" }}>
        ¿Quién es el impostor?
      </p>
      <p className="mb-4 mt-1 text-center text-xs uppercase tracking-widest text-gray-500">
        Votaron {votedCount} de {voterCount}
      </p>
      <ul className="flex flex-col gap-2">
        {players.map((name, seat) =>
          seat === mySeat ? null : (
            <li key={seat}>
              <button
                type="button"
                onClick={() => setSelected(seat)}
                className={`btn-press flex w-full items-center gap-3 rounded-2xl border-2 px-4 py-3 text-left transition ${
                  selected === seat ? "border-red-500 bg-red-950/40" : "border-[#2a2a5a] bg-[#0a0a20]"
                }`}
              >
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#1a1a3a] text-sm font-black text-white">
                  {Array.from(name)[0]?.toUpperCase()}
                </span>
                <span className="flex-1 truncate text-lg font-bold text-white">{name}</span>
                {selected === seat && <span className="text-red-400">☠️</span>}
              </button>
            </li>
          )
        )}
      </ul>
      <button
        type="button"
        disabled={selected === null}
        onClick={() => selected !== null && onVote(selected)}
        className={`btn-press mt-4 w-full rounded-2xl py-4 text-lg font-black uppercase tracking-widest transition ${
          selected !== null ? "bg-red-600 text-white hover:bg-red-500 glow-red" : "cursor-not-allowed bg-[#0a0a1a] text-gray-600"
        }`}
      >
        {selected !== null ? `Votar por ${players[selected]}` : "Elige a alguien"}
      </button>
    </div>
  );
}
