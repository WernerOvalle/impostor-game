"use client";

import { useState } from "react";
import { Player } from "@/lib/gameLogic";

type Props = {
  players: Player[];
  onAllRevealed: () => void;
};

export default function WordRevealScreen({ players, onAllRevealed }: Props) {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [revealed, setRevealed] = useState(false);

  const currentPlayer = players[currentIndex];
  const isLastPlayer = currentIndex === players.length - 1;

  const handleNext = () => {
    if (isLastPlayer) {
      onAllRevealed();
    } else {
      setCurrentIndex(currentIndex + 1);
      setRevealed(false);
    }
  };

  return (
    <div className="min-h-screen min-h-dvh flex flex-col items-center justify-center px-4 sm:px-6 py-12 relative overflow-hidden">
      
      {/* ── Background Effects ── */}
      {revealed && currentPlayer.isImpostor && (
        <div className="absolute inset-0 bg-red-900/10 pointer-events-none animate-pulse mix-blend-overlay" />
      )}
      {revealed && !currentPlayer.isImpostor && (
        <div className="absolute inset-0 bg-green-900/10 pointer-events-none mix-blend-overlay" />
      )}

      {/* ── Progress Bar ── */}
      <div className="absolute top-10 w-full max-w-2xl px-6">
        <div className="flex items-center justify-between mb-3">
          <span className="text-xs text-gray-500 font-bold uppercase tracking-widest">
            Fase de Roles
          </span>
          <span className="text-xs font-black tracking-widest px-3 py-1 rounded-full bg-[#1a1a3a]/80 text-gray-300">
            {currentIndex + 1} / {players.length}
          </span>
        </div>
        <div className="flex gap-2">
          {players.map((_, i) => (
            <div
              key={i}
              className={`h-1.5 flex-1 rounded-full transition-all duration-500 ${
                i < currentIndex
                  ? "bg-red-600 shadow-[0_0_8px_rgba(239,68,68,0.8)]"
                  : i === currentIndex
                  ? "bg-red-400 opacity-80 animate-pulse"
                  : "bg-[#1e1e40]"
              }`}
            />
          ))}
        </div>
      </div>

      {/* ── Main Container ── */}
      <div className="w-full max-w-xl flex-1 flex flex-col justify-center items-center relative z-10">
        
        {!revealed ? (
          /* ── Pantalla: Pasar el Teléfono ── */
          <div className="text-center w-full animate-slide-up">
            <div className="glass-panel rounded-[2rem] p-10 sm:p-16 mb-8 text-center border-t border-white/5 border-l border-white/5 shadow-2xl">
              <div className="text-6xl sm:text-7xl mb-6 select-none drop-shadow-[0_0_15px_rgba(255,255,255,0.2)]">📱</div>
              <p className="text-gray-400 text-sm font-bold uppercase tracking-widest mb-4">
                Pasa el dispositivo a
              </p>
              <h2
                className="text-4xl sm:text-6xl font-black text-white mb-6 truncate drop-shadow-lg"
                style={{ fontFamily: "var(--font-orbitron)" }}
              >
                {currentPlayer.name}
              </h2>
              <div className="w-16 h-1 bg-gradient-to-r from-transparent via-red-500 to-transparent mx-auto mb-6 opacity-50" />
              <p className="text-gray-500 text-sm sm:text-base leading-relaxed max-w-sm mx-auto font-medium">
                Asegúrate de que nadie más pueda ver la pantalla antes de revelar el rol.
              </p>
            </div>

            <button
              onClick={() => setRevealed(true)}
              className="btn-press w-full py-6 bg-gradient-to-r from-red-700 to-red-600 hover:from-red-600 hover:to-red-500 text-white rounded-2xl font-black tracking-widest text-base sm:text-lg uppercase transition glow-red shadow-[0_0_40px_rgba(239,68,68,0.4)] border border-red-500/50 pulse-glow"
              style={{ fontFamily: "var(--font-orbitron)" }}
            >
              Ver mi rol
            </button>
          </div>

        ) : (
          /* ── Pantalla: Mostrar Rol ── */
          <div className="text-center w-full animate-slide-up">
            <p className="text-gray-500 text-sm font-bold uppercase tracking-widest mb-6">
              Tu rol asignado, <span className="text-white bg-white/10 px-3 py-1 rounded-full ml-1">{currentPlayer.name}</span>
            </p>

            {currentPlayer.isImpostor ? (
              /* Impostor Card */
              <div className="rounded-[2.5rem] p-8 sm:p-12 lg:p-16 mb-8 border-2 border-red-900/80 bg-gradient-to-br from-[#1f0808] to-[#0a0202] glow-red animate-fade-in shadow-[0_20px_50px_rgba(220,38,38,0.15)] relative overflow-hidden">
                <div className="absolute top-0 right-0 w-64 h-64 bg-red-600/10 rounded-full blur-[80px] -translate-y-1/2 translate-x-1/3" />
                <div className="text-7xl sm:text-8xl lg:text-9xl mb-6 select-none relative z-10 drop-shadow-[0_0_20px_rgba(239,68,68,0.8)]">☠️</div>
                <p
                  className="text-red-500 text-4xl sm:text-5xl lg:text-7xl font-black tracking-wide sm:tracking-widest text-glow-red relative z-10"
                  style={{ fontFamily: "var(--font-orbitron)" }}
                >
                  IMPOSTOR
                </p>
                <div className="mt-8 border-t-2 border-red-900/30 pt-6 max-w-sm mx-auto relative z-10">
                  <p className="text-red-300 text-base font-semibold leading-relaxed">
                    No tienes palabra secreta. Escucha e intenta adivinarla.
                  </p>
                  <p className="text-red-500 text-sm font-bold mt-3 uppercase tracking-widest">
                    ¡Camúflate y sobrevive!
                  </p>
                </div>
              </div>
            ) : (
              /* Civil Card */
              <div className="rounded-[2.5rem] p-10 sm:p-16 mb-8 border-2 border-green-900/80 bg-gradient-to-br from-[#0a1f0d] to-[#020a03] glow-green animate-fade-in shadow-[0_20px_50px_rgba(34,197,94,0.15)] relative overflow-hidden">
                <div className="absolute top-0 left-0 w-64 h-64 bg-green-600/10 rounded-full blur-[80px] -translate-y-1/2 -translate-x-1/3" />
                <div className="text-8xl sm:text-9xl mb-6 select-none relative z-10 drop-shadow-[0_0_20px_rgba(34,197,94,0.6)]">🕵️</div>
                <p className="text-green-500/60 text-xs font-black uppercase tracking-widest mb-3 relative z-10">
                  Palabra secreta
                </p>
                <p
                  className="text-green-400 text-5xl sm:text-6xl font-black tracking-wide text-glow-green relative z-10 break-words"
                  style={{ fontFamily: "var(--font-orbitron)" }}
                >
                  {currentPlayer.word}
                </p>
                <div className="mt-8 border-t-2 border-green-900/30 pt-6 max-w-sm mx-auto relative z-10">
                  <p className="text-green-200 text-sm font-semibold leading-relaxed">
                    Di palabras relacionadas sutilmente.
                  </p>
                  <p className="text-green-500 text-xs font-bold mt-3 uppercase tracking-widest">
                    Encuentra al impostor antes de que adivine.
                  </p>
                </div>
              </div>
            )}

            <button
              onClick={handleNext}
              className="btn-press w-full py-6 glass-panel hover:bg-white/5 border border-white/10 hover:border-white/20 text-white rounded-2xl font-black tracking-widest text-base sm:text-lg uppercase transition shadow-xl"
              style={{ fontFamily: "var(--font-orbitron)" }}
            >
              {isLastPlayer ? "▶  EMPEZAR JUEGO" : "SIGUIENTE TURNO →"}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
