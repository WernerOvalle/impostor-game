"use client";

import { useEffect, useState } from "react";
import { DEBATE_SECONDS } from "@/lib/impostor/online";

/** Cuenta regresiva local hasta `endsAt` (ms, reloj de este teléfono). */
export default function DebateTimer({ endsAt }: { endsAt: number }) {
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 250);
    return () => clearInterval(id);
  }, []);

  const seconds = Math.max(0, Math.ceil((endsAt - now) / 1000));
  const mins = String(Math.floor(seconds / 60)).padStart(2, "0");
  const secs = String(seconds % 60).padStart(2, "0");
  const color = seconds > 60 ? "bg-green-500" : seconds > 20 ? "bg-yellow-500" : "bg-red-500";

  return (
    <div className="card w-full rounded-3xl p-5 text-center">
      <p className="text-xs font-bold uppercase tracking-widest text-gray-500">Tiempo de debate</p>
      <p
        className={`mt-1 text-5xl font-black tabular-nums text-white ${seconds <= 20 ? "animate-pulse" : ""}`}
        style={{ fontFamily: "var(--font-orbitron)" }}
      >
        {mins}:{secs}
      </p>
      <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-[#1a1a3a]">
        <div className={`h-full ${color} transition-all`} style={{ width: `${(seconds / DEBATE_SECONDS) * 100}%` }} />
      </div>
      <p className="mt-3 text-xs text-gray-500">Digan una palabra relacionada cada uno y descubran al impostor.</p>
    </div>
  );
}
