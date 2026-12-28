"use client";

import { useEffect, useState } from "react";
import BackToMenu from "@/components/BackToMenu";
import { runEvals } from "@/lib/llm/eval";

export default function EvalPage() {
  const [rows, setRows] = useState<{ name: string; ok: boolean }[] | null>(null);

  useEffect(() => {
    void runEvals().then(setRows);
  }, []);

  const passed = rows?.filter((r) => r.ok).length ?? 0;

  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-2xl flex-col gap-6 px-4 py-6">
      <BackToMenu />
      <div>
        <h1 className="text-3xl font-black uppercase tracking-widest text-white" style={{ fontFamily: "var(--font-orbitron)" }}>
          Pruebas de la IA
        </h1>
        <p className="mt-3 text-sm text-gray-400">
          Revisan las reglas que adaptan los retos. Corren en este navegador y no necesitan clave.
        </p>
      </div>
      {!rows ? (
        <p className="text-gray-400">Ejecutando…</p>
      ) : (
        <>
          <p className="text-lg font-bold text-sky-300">
            {passed} de {rows.length} pruebas pasaron
          </p>
          <ul className="flex flex-col gap-2">
            {rows.map((r) => (
              <li key={r.name} className="flex items-start gap-3 rounded-2xl border border-[#202040] bg-[#0a0a20] px-4 py-3">
                <span className={r.ok ? "text-emerald-300" : "text-rose-300"}>{r.ok ? "Pasó" : "Falló"}</span>
                <span>{r.name}</span>
              </li>
            ))}
          </ul>
        </>
      )}
    </main>
  );
}
