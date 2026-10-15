"use client";

import type { ResultState } from "@/lib/impostor/online";

export default function OnlineResults({ state }: { state: ResultState }) {
  const { players, votes, mostVoted, caught, impostors, secretWord, category, isImpostor } = state;
  const impostorSet = new Set(impostors);
  const order = players.map((_, i) => i).sort((a, b) => votes[b] - votes[a]);
  const iWon = isImpostor ? !caught : caught;

  return (
    <div className="flex w-full flex-col gap-4 animate-slide-up">
      <div
        className={`rounded-3xl border-2 p-6 text-center ${
          caught ? "border-green-700/60 bg-gradient-to-b from-[#0a1f0d] to-[#051007]" : "border-red-800/60 bg-gradient-to-b from-[#1f0808] to-[#100404]"
        }`}
      >
        <p className="text-5xl">{caught ? "🎉" : "☠️"}</p>
        <p
          className={`mt-2 text-2xl font-black uppercase tracking-wider ${caught ? "text-green-400" : "text-red-400"}`}
          style={{ fontFamily: "var(--font-orbitron)" }}
        >
          {caught ? "¡Atraparon al impostor!" : impostors.length > 1 ? "¡Ganan los impostores!" : "¡Gana el impostor!"}
        </p>
        <p className="mt-2 text-sm text-gray-300">
          {mostVoted === null
            ? "Hubo empate en la votación."
            : `El más votado fue ${players[mostVoted]}${impostorSet.has(mostVoted) ? ", que era impostor." : ", que era civil."}`}
        </p>
        <p className={`mt-3 text-lg font-black ${iWon ? "text-yellow-300" : "text-gray-500"}`}>
          {isImpostor ? "Eras impostor" : "Eras civil"} · {iWon ? "¡Ganaste!" : "Perdiste"}
        </p>
      </div>

      <div className="card rounded-3xl p-5 text-center">
        <p className="text-xs font-bold uppercase tracking-widest text-green-400">{category}</p>
        <p className="mt-1 text-xs uppercase tracking-widest text-gray-500">La palabra secreta era</p>
        <p className="mt-1 break-words text-3xl font-black text-white" style={{ fontFamily: "var(--font-orbitron)" }}>
          {secretWord}
        </p>
      </div>

      <div className="card rounded-3xl p-5">
        <p className="mb-3 text-xs font-bold uppercase tracking-widest text-gray-400">Votos</p>
        <ul className="flex flex-col gap-2">
          {order.map((seat) => (
            <li
              key={seat}
              className={`flex items-center gap-3 rounded-xl border px-4 py-2 ${
                impostorSet.has(seat) ? "border-red-900/80 bg-red-950/30" : "border-[#202040] bg-[#0a0a20]"
              }`}
            >
              <span className="flex-1 truncate font-bold text-white">
                {players[seat]}
                {seat === state.seat && <span className="text-gray-500"> (tú)</span>}
              </span>
              {impostorSet.has(seat) && <span className="text-xs font-black uppercase text-red-400">Impostor</span>}
              <span className="w-16 text-right font-black text-yellow-300">
                {votes[seat]} {votes[seat] === 1 ? "voto" : "votos"}
              </span>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
