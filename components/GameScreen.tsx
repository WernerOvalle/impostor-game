"use client";

import { useState, useEffect, useCallback } from "react";
import { Player } from "@/lib/gameLogic";

type Props = {
  players: Player[];
  secretWord: string;
  category: string;
  onReveal: () => void;
  onPlayAgain: () => void;
  showResult: boolean;
};

export default function GameScreen({
  players,
  secretWord,
  category,
  onReveal,
  onPlayAgain,
  showResult,
}: Props) {
  const [seconds, setSeconds] = useState(180);
  const [running, setRunning] = useState(true);
  const [confirmReveal, setConfirmReveal] = useState(false);

  const impostors = players.filter((p) => p.isImpostor);
  const civilians = players.filter((p) => !p.isImpostor);

  const tick = useCallback(() => setSeconds((s) => (s > 0 ? s - 1 : 0)), []);

  useEffect(() => {
    if (!running || showResult || seconds === 0) return;
    const interval = setInterval(tick, 1000);
    return () => clearInterval(interval);
  }, [running, showResult, tick, seconds]);

  const mins = String(Math.floor(seconds / 60)).padStart(2, "0");
  const secs = String(seconds % 60).padStart(2, "0");
  const timerPercent = (seconds / 180) * 100;

  const timerTheme =
    seconds > 60
      ? { border: "border-green-900/50", bg: "from-[#0a1a0f] to-[#040805]", bar: "bg-green-500", text: "text-white", glow: "0 2px 6px rgba(0,0,0,0.95), 0 0 18px rgba(34,197,94,0.4)" }
      : seconds > 20
      ? { border: "border-yellow-900/50", bg: "from-[#1a180a] to-[#080703]", bar: "bg-yellow-500", text: "text-white", glow: "0 2px 6px rgba(0,0,0,0.95), 0 0 18px rgba(234,179,8,0.45)" }
      : { border: "border-red-900/50", bg: "from-[#2a0a0a] to-[#080202]", bar: "bg-red-500 shadow-[0_0_10px_rgba(239,68,68,0.8)]", text: "text-white animate-pulse", glow: "0 2px 6px rgba(0,0,0,0.95), 0 0 18px rgba(239,68,68,0.5)" };

  /* ── RESULTADO ── */
  if (showResult) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center px-4 py-12">
        <div className="w-full max-w-4xl flex flex-col items-center animate-slide-up">
          <h2
            className="text-4xl sm:text-5xl font-black text-center text-white tracking-widest mb-10 uppercase"
            style={{ fontFamily: "var(--font-orbitron)", textShadow: "0 2px 6px rgba(0,0,0,0.95), 0 0 18px rgba(239,68,68,0.5)" }}
          >
            RESULTADO FINAL
          </h2>

          <div className="glass-panel w-full rounded-3xl p-8 sm:p-10 grid grid-cols-1 md:grid-cols-2 gap-8 lg:gap-12 relative overflow-hidden">
            <div className="absolute top-0 left-0 w-96 h-96 bg-red-600/5 rounded-full blur-[100px] -translate-y-1/2 -translate-x-1/3" />
            <div className="absolute bottom-0 right-0 w-96 h-96 bg-green-600/5 rounded-full blur-[100px] translate-y-1/2 translate-x-1/3" />

            {/* Columna izquierda: Palabra e Impostores */}
            <div className="flex flex-col gap-6 relative z-10">
              
              {/* Palabra */}
              <div className="rounded-2xl p-8 border-2 border-green-900/60 bg-gradient-to-b from-[#0a1f0d] to-[#051007] text-center shadow-[0_10px_30px_rgba(34,197,94,0.1)]">
                <div className="inline-block px-4 py-1 bg-green-950/40 rounded-full mb-3 border border-green-800/30">
                  <p className="text-green-400 text-xs font-bold uppercase tracking-widest">{category}</p>
                </div>
                <p className="text-gray-400 text-xs uppercase tracking-widest mb-2 font-medium">La palabra secreta era</p>
                <p
                  className="text-white text-4xl sm:text-5xl font-black break-words"
                  style={{ fontFamily: "var(--font-orbitron)", textShadow: "0 2px 6px rgba(0,0,0,0.95), 0 0 16px rgba(34,197,94,0.45)" }}
                >
                  {secretWord}
                </p>
              </div>

              {/* Impostores */}
              <div className="rounded-2xl p-8 border-2 border-red-900/60 bg-gradient-to-b from-[#1f0808] to-[#100404] shadow-[0_10px_30px_rgba(239,68,68,0.1)] relative">
                <div className="absolute -top-5 left-1/2 -translate-x-1/2 bg-red-950 border-2 border-red-900 text-red-500 text-2xl w-10 h-10 flex items-center justify-center rounded-full shadow-[0_0_15px_rgba(239,68,68,0.5)]">
                  ☠️
                </div>
                <p className="text-red-400/80 text-xs uppercase tracking-widest mb-4 text-center font-bold mt-2">
                  {impostors.length > 1 ? "Los impostores ocultos eran" : "El impostor oculto era"}
                </p>
                <div className="space-y-3">
                  {impostors.map((p) => (
                    <div
                      key={p.name}
                      className="bg-black/40 border border-red-900/80 rounded-xl px-5 py-4 text-red-400 font-black text-center text-xl sm:text-2xl shadow-inner shadow-red-900/20"
                      style={{ fontFamily: "var(--font-orbitron)" }}
                    >
                      {p.name}
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* Columna derecha: Civiles y Acciones */}
            <div className="flex flex-col h-full relative z-10">
              
              {/* Civiles */}
              <div className="bg-black/30 border border-[#2a2a5a]/50 rounded-2xl p-8 flex-1 flex flex-col">
                <p className="text-gray-500 text-xs font-bold uppercase tracking-widest mb-5 flex items-center gap-2">
                  <span className="w-6 h-px bg-gray-700 flex-1" />
                  Civiles Identificados ({civilians.length})
                  <span className="w-6 h-px bg-gray-700 flex-1" />
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 flex-1 content-start">
                  {civilians.map((p) => (
                    <div
                      key={p.name}
                      className="flex items-center gap-3 bg-[#0a0a20] border border-green-900/40 hover:border-green-700/50 rounded-xl px-4 py-3 transition-colors"
                    >
                      <div className="w-6 h-6 rounded-full bg-green-950/50 flex items-center justify-center border border-green-800">
                        <span className="text-green-500 text-sm">✓</span>
                      </div>
                      <span className="text-white text-sm font-semibold truncate">{p.name}</span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Botón Replay */}
              <div className="mt-8 pt-6 border-t border-[#2a2a5a]/50">
                <button
                  onClick={onPlayAgain}
                  className="btn-press w-full py-5 bg-gradient-to-r from-red-700 to-red-600 hover:from-red-600 hover:to-red-500 text-white rounded-2xl font-black tracking-widest text-lg uppercase transition glow-red shadow-[0_0_30px_rgba(239,68,68,0.4)] border border-red-500/50 pulse-glow"
                  style={{ fontFamily: "var(--font-orbitron)" }}
                >
                  <span className="mr-2 text-xl inline-block -translate-y-px">↺</span> VOLVER A JUGAR
                </button>
              </div>
            </div>

          </div>
        </div>
      </div>
    );
  }

  /* ── EN JUEGO ── */
  return (
    <div className="min-h-screen flex flex-col items-center justify-center px-4 py-10 relative overflow-hidden">
      
      {/* Background Pulse Effect based on timer */}
      <div className={`absolute inset-0 transition-colors duration-1000 mix-blend-overlay opacity-10 pointer-events-none ${
        seconds > 60 ? "bg-green-900" : seconds > 20 ? "bg-yellow-900" : "bg-red-900 animate-pulse"
      }`} />

      <div className="w-full max-w-5xl flex flex-col items-center animate-slide-up relative z-10">
        
        <div className="text-center mb-8">
          <h2
            className="text-3xl sm:text-5xl font-black text-red-500 tracking-widest mb-2 uppercase drop-shadow-[0_0_15px_rgba(239,68,68,0.6)]"
            style={{ fontFamily: "var(--font-orbitron)" }}
          >
            RONDA EN CURSO
          </h2>
          <p className="text-gray-400 text-xs sm:text-sm font-bold uppercase tracking-widest">
            Digas palabras relacionadas · Analiza · Vota al impostor
          </p>
        </div>

        {/* ── Timer Central (Hero) ── */}
        <div className={`w-full rounded-[2.5rem] p-8 sm:p-12 mb-8 border-2 ${timerTheme.border} bg-gradient-to-b ${timerTheme.bg} shadow-2xl relative overflow-hidden transition-all duration-1000`}>
          {seconds <= 20 && <div className="absolute inset-0 bg-red-600/5 animate-pulse mix-blend-screen" />}
          
          <p className="text-gray-500 text-xs font-bold uppercase tracking-widest mb-6 text-center">
            TIEMPO RESTANTE DE DEBATE
          </p>
          
          <div className="flex justify-center mb-8 relative z-10">
            <p
              className={`text-6xl sm:text-8xl lg:text-[9rem] font-black tabular-nums leading-none tracking-tight ${timerTheme.text}`}
              style={{ fontFamily: "var(--font-orbitron)", textShadow: timerTheme.glow }}
            >
              {mins}:{secs}
            </p>
          </div>

          <div className="w-full max-w-2xl mx-auto bg-black/60 rounded-full h-2.5 mb-8 overflow-hidden border border-white/5 relative z-10">
            <div
              className={`h-full rounded-full transition-all duration-1000 ease-linear ${timerTheme.bar}`}
              style={{ width: `${timerPercent}%` }}
            />
          </div>
          
          <div className="flex gap-4 justify-center relative z-10">
            <button
              onClick={() => setRunning((r) => !r)}
              className="btn-press bg-[#0a0a20]/80 border-2 border-[#2a2a5a] hover:border-gray-500 text-gray-300 hover:text-white text-xs font-bold uppercase tracking-widest px-8 py-4 rounded-2xl transition backdrop-blur-md shadow-lg"
            >
              {running ? "⏸ PAUSAR RELOJ" : "▶ REANUDAR"}
            </button>
            <button
              onClick={() => { setSeconds(180); setRunning(true); }}
              className="btn-press bg-[#0a0a20]/80 border-2 border-[#2a2a5a] hover:border-gray-500 text-gray-300 hover:text-white text-xs font-bold uppercase tracking-widest px-8 py-4 rounded-2xl transition backdrop-blur-md shadow-lg flex items-center gap-2"
            >
              <span className="text-base leading-none -translate-y-0.5">↺</span> <span>REINICIAR 3:00</span>
            </button>
          </div>
        </div>

        {/* ── 2 Columnas: Jugadores vs Acciones ── */}
        <div className="w-full grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8">
          
          {/* Jugadores Activos */}
          <div className="glass-panel rounded-3xl p-6 sm:p-8 lg:col-span-7 flex flex-col">
            <div className="flex items-center justify-between mb-5">
              <p className="text-gray-400 text-xs font-bold uppercase tracking-widest">
                Jugadores Activos
              </p>
              <span className="text-xs px-3 py-1 bg-white/5 border border-white/10 rounded-full text-gray-300 font-bold">
                {players.length} Total
              </span>
            </div>
            
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 overflow-y-auto pr-1">
              {players.map((p, i) => (
                <div
                  key={p.name}
                  className="bg-[#050510]/50 border border-[#2a2a5a]/50 hover:border-[#4a4a8a]/50 rounded-xl px-4 py-3 text-gray-300 hover:text-white text-sm font-semibold text-center truncate transition-colors shadow-inner shadow-black/50"
                >
                  {p.name}
                </div>
              ))}
            </div>
          </div>

          {/* Reglas & Revelar */}
          <div className="glass-panel rounded-3xl p-6 sm:p-8 lg:col-span-5 flex flex-col justify-between h-full">
            <div className="mb-8">
              <p className="text-gray-400 text-xs font-bold uppercase tracking-widest mb-5">Dinámica</p>
              <div className="space-y-4">
                {[
                  { icon: "📢", text: "Habla", sub: "1 palabra relacionada" },
                  { icon: "🤫", text: "Analiza", sub: "quién está perdido" },
                  { icon: "🗳️", text: "Vota", sub: "al finalizar el debate" },
                ].map(({ icon, text, sub }) => (
                  <div key={text} className="flex items-center gap-4 bg-black/20 p-3 rounded-xl border border-white/5">
                    <span className="text-2xl drop-shadow-md bg-white/5 w-10 h-10 flex items-center justify-center rounded-lg">{icon}</span>
                    <div className="flex flex-col">
                      <span className="text-white text-sm font-bold uppercase tracking-wide">{text}</span>
                      <span className="text-gray-500 text-xs font-medium">{sub}</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Botón Revelar */}
            {!confirmReveal ? (
              <button
                onClick={() => setConfirmReveal(true)}
                className="btn-press w-full py-5 bg-gradient-to-r from-red-700 to-red-600 hover:from-red-600 hover:to-red-500 text-white rounded-2xl font-black tracking-widest text-sm sm:text-base uppercase transition glow-red shadow-[0_0_30px_rgba(239,68,68,0.4)] border border-red-500/50 pulse-glow mt-auto"
                style={{ fontFamily: "var(--font-orbitron)" }}
              >
                REVELAR RESULTADO
              </button>
            ) : (
              <div className="bg-red-950/40 border-2 border-red-900 rounded-2xl p-5 mt-auto relative overflow-hidden">
                <div className="absolute inset-0 bg-gradient-to-t from-red-900/20 to-transparent" />
                <p className="text-red-200 text-sm font-bold text-center mb-5 uppercase tracking-widest relative z-10 drop-shadow-md">
                  ¿Seguro? Terminará el juego.
                </p>
                <div className="flex gap-3 relative z-10">
                  <button
                    onClick={() => setConfirmReveal(false)}
                    className="btn-press flex-1 py-3 bg-black/60 border border-gray-700 hover:border-gray-500 text-gray-300 rounded-xl font-bold text-xs uppercase tracking-widest transition"
                  >
                    Cancelar
                  </button>
                  <button
                    onClick={onReveal}
                    className="btn-press flex-1 py-3 bg-red-600 hover:bg-red-500 text-white border border-red-400 rounded-xl font-black text-xs uppercase tracking-widest transition shadow-[0_0_15px_rgba(239,68,68,0.5)]"
                  >
                    CONFIRMAR ☠️
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>

      </div>
    </div>
  );
}
