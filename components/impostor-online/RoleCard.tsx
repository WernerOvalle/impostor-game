"use client";

import { useState } from "react";

type Props = { isImpostor: boolean; word: string | null; compact?: boolean };

/** Rol privado: oculto por defecto, se muestra solo mientras el jugador lo pide. */
export default function RoleCard({ isImpostor, word, compact = false }: Props) {
  const [visible, setVisible] = useState(false);

  return (
    <button
      type="button"
      onClick={() => setVisible((v) => !v)}
      className={`btn-press w-full rounded-3xl border-2 text-center transition ${compact ? "p-4" : "p-8"} ${
        !visible
          ? "border-[#2a2a5a] bg-[#0a0a20]"
          : isImpostor
            ? "border-red-700/70 bg-gradient-to-b from-[#1f0808] to-[#100404] glow-red"
            : "border-green-800/70 bg-gradient-to-b from-[#0a1f0d] to-[#051007] glow-green"
      }`}
      aria-label={visible ? "Ocultar mi rol" : "Ver mi rol"}
    >
      {!visible ? (
        <>
          <p className={`${compact ? "text-3xl" : "text-5xl"} mb-2`}>🔒</p>
          <p className="text-sm font-bold uppercase tracking-widest text-gray-400">Toca para ver tu rol</p>
          <p className="mt-1 text-xs text-gray-600">Que nadie más mire tu pantalla</p>
        </>
      ) : isImpostor ? (
        <>
          <p className={`${compact ? "text-3xl" : "text-5xl"} mb-2`}>☠️</p>
          <p
            className={`${compact ? "text-2xl" : "text-4xl"} font-black uppercase tracking-widest text-red-500 text-glow-red`}
            style={{ fontFamily: "var(--font-orbitron)" }}
          >
            Impostor
          </p>
          <p className="mt-2 text-sm text-red-300/80">No sabes la palabra. Disimula.</p>
          <p className="mt-3 text-xs text-gray-500">Toca para ocultar</p>
        </>
      ) : (
        <>
          <p className="text-xs font-bold uppercase tracking-widest text-green-400/80">Tu palabra es</p>
          <p
            className={`${compact ? "text-3xl" : "text-5xl"} mt-2 break-words font-black text-white`}
            style={{ fontFamily: "var(--font-orbitron)", textShadow: "0 2px 6px rgba(0,0,0,0.95), 0 0 16px rgba(34,197,94,0.45)" }}
          >
            {word}
          </p>
          <p className="mt-3 text-xs text-gray-500">Toca para ocultar</p>
        </>
      )}
    </button>
  );
}
