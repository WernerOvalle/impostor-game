"use client";

import { useState, useRef, useEffect } from "react";

type Props = {
  onStart: (playerNames: string[], impostorCount: number) => void;
};

const COLORS = [
  "bg-red-500", "bg-blue-500", "bg-green-500", "bg-yellow-500",
  "bg-purple-500", "bg-pink-500", "bg-orange-500", "bg-cyan-500",
  "bg-lime-500", "bg-rose-500", "bg-indigo-500", "bg-amber-500",
];

export default function SetupScreen({ onStart }: Props) {
  const [playerInput, setPlayerInput] = useState("");
  const [players, setPlayers] = useState<string[]>([]);
  const [impostorCount, setImpostorCount] = useState(1);
  const [error, setError] = useState("");
  const inputRef = useRef<HTMLInputElement>(null);

  const maxImpostors = Math.max(1, players.length - 2);
  const canStart = players.length >= 3;

  useEffect(() => {
    if (impostorCount > maxImpostors && maxImpostors > 0) {
      setImpostorCount(maxImpostors);
    }
  }, [players.length, maxImpostors, impostorCount]);

  const addPlayer = () => {
    const name = playerInput.trim();
    if (!name) return;
    if (players.includes(name)) { setError("Ese nombre ya existe"); return; }
    if (players.length >= 12) { setError("Máximo 12 jugadores"); return; }
    setPlayers([...players, name]);
    setPlayerInput("");
    setError("");
    inputRef.current?.focus();
  };

  const removePlayer = (name: string) => {
    setPlayers((prev) => prev.filter((p) => p !== name));
  };

  const handleStart = () => {
    if (!canStart) { setError("Necesitas al menos 3 jugadores"); return; }
    onStart(players, impostorCount);
  };

  return (
    <div className="min-h-screen min-h-dvh flex flex-col items-center justify-center px-4 py-12">
      {/* Container global centrado */}
      <div className="w-full max-w-5xl flex flex-col items-center">
        
        {/* ── Header ── */}
        <div className="text-center mb-10 animate-slide-up">
          <div className="text-6xl mb-4 select-none drop-shadow-[0_0_15px_rgba(239,68,68,0.5)]">☠️</div>
          <h1
            className="text-4xl sm:text-6xl font-black tracking-widest text-red-500 uppercase text-glow-red"
            style={{ fontFamily: "var(--font-orbitron)" }}
          >
            IMPOSTOR
          </h1>
          <p className="text-gray-400 mt-3 text-xs sm:text-sm tracking-widest uppercase font-semibold">
            ¿Quién no sabe la palabra secreta?
          </p>
        </div>

        {/* ── Layout Glass Panel Unificado ── */}
        <div className="glass-panel rounded-3xl p-6 sm:p-10 w-full grid grid-cols-1 lg:grid-cols-2 gap-8 lg:gap-12 animate-slide-up" style={{ animationDelay: "0.1s" }}>

          {/* ── Columna Izquierda: Input y Jugadores ── */}
          <div className="flex flex-col h-full">
            {/* Input Header */}
            <div className="mb-5">
              <label className="block text-xs text-gray-400 font-bold uppercase tracking-widest mb-3 pl-1">
                Agregar jugador
              </label>
              <div className="flex gap-2 relative items-stretch">
                <input
                  ref={inputRef}
                  type="text"
                  value={playerInput}
                  onChange={(e) => { setPlayerInput(e.target.value); setError(""); }}
                  onKeyDown={(e) => e.key === "Enter" && addPlayer()}
                  placeholder="Nombre..."
                  maxLength={20}
                  autoComplete="off"
                  className="flex-1 min-w-0 bg-[#050510] border border-[#2a2a5a] focus:border-red-500 focus:ring-1 focus:ring-red-500 rounded-2xl px-4 sm:px-5 py-3.5 sm:py-4 text-sm sm:text-base text-white outline-none transition placeholder-gray-700 shadow-inner"
                />
                <button
                  onClick={addPlayer}
                  className="btn-press w-12 sm:w-14 bg-red-600 hover:bg-red-500 active:bg-red-700 text-white rounded-2xl text-2xl font-black transition flex items-center justify-center shrink-0 glow-red"
                >
                  +
                </button>
              </div>
              {error && <p className="text-red-400 text-xs mt-3 pl-2 animate-fade-in">{error}</p>}
            </div>

            {/* Lista Jugadores */}
            <div className="flex flex-col flex-1 bg-[#050510]/50 border border-[#2a2a5a]/50 rounded-2xl p-5 overflow-hidden">
              <div className="flex items-center justify-between mb-4">
                <span className="text-xs text-gray-500 font-bold uppercase tracking-widest">Alineación</span>
                <span className={`text-xs px-2.5 py-1 rounded-full font-black tracking-wider ${
                  players.length >= 3 ? "bg-green-500/20 text-green-400" : "bg-[#1a1a3a] text-gray-500"
                }`}>
                  {players.length} / 12
                </span>
              </div>

              {players.length === 0 ? (
                <div className="flex-1 flex flex-col items-center justify-center py-8 text-center">
                  <div className="text-4xl mb-4 opacity-20">👤</div>
                  <p className="text-gray-600 text-sm font-medium max-w-[200px]">
                    Agrega al menos 3 jugadores para comenzar el juego.
                  </p>
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 xl:grid-cols-2 gap-2.5 overflow-y-auto pr-1 pb-1">
                  {players.map((player, i) => (
                    <div
                      key={player}
                      className="flex items-center gap-3 bg-[#0a0a20] border border-[#202040] hover:border-[#3a3a60] rounded-xl px-3 py-3 transition group relative overflow-hidden"
                    >
                      <div className={`w-8 h-8 ${COLORS[i % COLORS.length]} rounded-full flex items-center justify-center text-white text-xs font-black shrink-0 shadow-lg shadow-black/50 z-10`}>
                        {player[0].toUpperCase()}
                      </div>
                      <span className="text-white text-sm font-semibold flex-1 truncate z-10">{player}</span>
                      <button
                        onClick={() => removePlayer(player)}
                        className="btn-press w-8 h-8 flex items-center justify-center text-gray-600 hover:text-red-400 hover:bg-red-950/40 rounded-lg text-xl leading-none transition z-10"
                        aria-label={`Eliminar ${player}`}
                      >
                        ×
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* ── Columna Derecha: Configuración y Acciones ── */}
          <div className="flex flex-col h-full justify-between">
            <div className="flex flex-col gap-6">
              
              {/* Config. Impostores */}
              <div className="bg-[#050510]/50 border border-[#2a2a5a]/50 rounded-2xl p-6">
                <div className="flex items-center justify-between mb-4">
                  <span className="text-xs text-gray-400 font-bold uppercase tracking-widest">
                    Impostores ocultos
                  </span>
                  {canStart && (
                    <span className="text-red-500 font-black text-xl drop-shadow-[0_0_8px_rgba(239,68,68,0.8)]" style={{ fontFamily: "var(--font-orbitron)" }}>
                      {impostorCount}
                    </span>
                  )}
                </div>

                {!canStart ? (
                  <div className="flex items-center gap-4 bg-[#0a0a20] border border-dashed border-[#3a3a60] rounded-xl p-5">
                    <span className="text-3xl opacity-40 grayscale">☠️</span>
                    <p className="text-gray-500 text-sm font-medium leading-relaxed">
                      Faltan <strong className="text-white">{3 - players.length}</strong> jugador{3 - players.length !== 1 ? "es" : ""} más para desbloquear los ajustes.
                    </p>
                  </div>
                ) : (
                  <>
                    <div className="flex gap-2.5 flex-wrap">
                      {Array.from({ length: maxImpostors }, (_, i) => i + 1).map((n) => (
                        <button
                          key={n}
                          onClick={() => setImpostorCount(n)}
                          className={`btn-press w-14 h-14 rounded-xl text-base font-black border-2 transition ${
                            impostorCount === n
                              ? "bg-red-600 border-red-400 text-white glow-red shadow-[inset_0_2px_4px_rgba(255,255,255,0.3)]"
                              : "bg-[#0a0a20] border-[#2a2a5a] text-gray-400 hover:border-red-500/50 hover:text-red-400 hover:bg-[#150a15]"
                          }`}
                        >
                          {n}
                        </button>
                      ))}
                    </div>

                    {/* Resumen Visual de Roles */}
                    <div className="mt-6 pt-5 border-t border-[#2a2a5a]/50">
                      <div className="flex flex-wrap gap-2 mb-3">
                        {players.map((_, i) => (
                          <div
                            key={i}
                            className={`w-3.5 h-3.5 rounded-full transition-all ${
                              i < impostorCount ? "bg-red-500 shadow-[0_0_8px_rgba(239,68,68,0.8)]" : "bg-green-600/60"
                            }`}
                          />
                        ))}
                      </div>
                      <div className="flex gap-5 text-xs font-semibold uppercase tracking-widest">
                        <span className="text-red-400 flex items-center gap-1.5">
                          <span className="w-2.5 h-2.5 rounded-full bg-red-500 inline-block" /> {impostorCount} Impostor{impostorCount !== 1 ? "es" : ""}
                        </span>
                        <span className="text-green-500/80 flex items-center gap-1.5">
                          <span className="w-2.5 h-2.5 rounded-full bg-green-600/60 inline-block" /> {players.length - impostorCount} Civil{players.length - impostorCount !== 1 ? "es" : ""}
                        </span>
                      </div>
                    </div>
                  </>
                )}
              </div>

              {/* Mini Reglas */}
              <div className="bg-[#050510]/30 rounded-2xl p-5 border border-[#1e1e40]/50">
                <p className="text-xs text-gray-500 font-bold uppercase tracking-widest mb-3 pl-1">Dinámica</p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="flex items-center gap-3">
                    <span className="text-xl">📱</span> <span className="text-gray-400 text-xs font-medium">Mira tu rol en secreto</span>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="text-xl">💬</span> <span className="text-gray-400 text-xs font-medium">Di una palabra vinculada</span>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="text-xl">☠️</span> <span className="text-gray-400 text-xs font-medium">El impostor no la sabe</span>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="text-xl">🗳️</span> <span className="text-gray-400 text-xs font-medium">Vota para descubrirlo</span>
                  </div>
                </div>
              </div>
            </div>

            {/* Start Button */}
            <div className="mt-8 lg:mt-0 pt-6">
              <button
                onClick={handleStart}
                disabled={!canStart}
                className={`btn-press w-full py-5 rounded-2xl font-black tracking-widest text-lg uppercase transition shadow-2xl relative overflow-hidden ${
                  canStart
                    ? "bg-red-600 hover:bg-red-500 text-white glow-red border border-red-400/50 pulse-glow"
                    : "bg-[#0a0a1a] text-gray-600 border-2 border-[#1e1e40] cursor-not-allowed"
                }`}
                style={{ fontFamily: "var(--font-orbitron)" }}
              >
                {canStart && <div className="absolute inset-0 bg-white/10 w-full h-full skew-x-12 translate-x-[-100%] animate-[shimmer_2s_infinite]" />}
                {canStart ? "▶  INICIAR JUEGO" : `FALTAN JUGADORES`}
              </button>
            </div>
          </div>
        </div>

        {/* ── Footer Credit ── */}
        <p className="mt-8 text-gray-600 text-xs tracking-widest uppercase font-semibold animate-slide-up" style={{ animationDelay: "0.2s" }}>
          Made by Werner Ovalle
        </p>
      </div>
    </div>
  );
}
