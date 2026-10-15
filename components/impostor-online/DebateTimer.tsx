"use client";

import { useEffect, useState } from "react";
import { DEBATE_SECONDS } from "@/lib/impostor/online";

type Props = {
  /** Segundos restantes cuando se recibió/calculó el estado. */
  secondsLeft: number;
  /** Momento (reloj de este teléfono) en que se recibió/calculó `secondsLeft`. */
  receivedAt: number;
  paused: boolean;
  isHost?: boolean;
};

/** Reloj del debate. Cuenta localmente; en pausa queda fijo. Al llegar a 0 no hace nada solo. */
export default function DebateTimer({ secondsLeft, receivedAt, paused, isHost = false }: Props) {
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    if (paused) return;
    const id = setInterval(() => setNow(Date.now()), 250);
    return () => clearInterval(id);
  }, [paused]);

  const seconds = paused
    ? secondsLeft
    : Math.max(0, Math.ceil((receivedAt + secondsLeft * 1000 - Math.max(now, receivedAt)) / 1000));
  const mins = String(Math.floor(seconds / 60)).padStart(2, "0");
  const secs = String(seconds % 60).padStart(2, "0");
  const color = seconds > 60 ? "bg-green-500" : seconds > 20 ? "bg-yellow-500" : "bg-red-500";
  const timeUp = seconds === 0;

  return (
    <div className="card w-full rounded-3xl p-5 text-center">
      <p className="text-xs font-bold uppercase tracking-widest text-gray-500">
        {paused ? "⏸ En pausa" : timeUp ? "¡Tiempo!" : "Tiempo de debate"}
      </p>
      <p
        className={`mt-1 text-5xl font-black tabular-nums ${paused ? "text-gray-500" : "text-white"} ${
          !paused && seconds <= 20 && !timeUp ? "animate-pulse" : ""
        }`}
        style={{ fontFamily: "var(--font-orbitron)" }}
      >
        {mins}:{secs}
      </p>
      <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-[#1a1a3a]">
        <div className={`h-full ${color} transition-all`} style={{ width: `${(seconds / DEBATE_SECONDS) * 100}%` }} />
      </div>
      <p className="mt-3 text-xs text-gray-500">
        {timeUp
          ? isHost
            ? "Debatan lo que quieran y toca «Votar ahora» cuando estén listos."
            : "Debatan lo que quieran; el anfitrión abrirá la votación."
          : paused
            ? isHost
              ? "Reloj en pausa: tómense el tiempo que quieran."
              : "El anfitrión pausó el reloj."
            : "Digan una palabra relacionada cada uno y descubran al impostor."}
      </p>
    </div>
  );
}
