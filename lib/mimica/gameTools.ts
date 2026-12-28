import type { LlmTool } from "@/lib/llm/tools";
import { hitRate, suggestLevel, type RoundResult } from "./adaptive";

export function mimicaTools(history: RoundResult[], players: number): LlmTool[] {
  return [
    {
      name: "ver_resultados",
      description: "últimos retos, su nivel y cuántas personas adivinaron",
      run: () =>
        history.slice(-6).map((r) => ({
          reto: r.reto,
          nivel: r.nivel,
          aciertos: `${r.aciertos} de ${r.posibles}`,
          saltado: r.saltado,
        })),
    },
    {
      name: "resumen_partida",
      description: "cuántos juegan y qué porcentaje adivina en promedio",
      run: () => ({
        jugadores: players,
        rondas: history.length,
        promedio: history.length
          ? `${Math.round((history.reduce((s, r) => s + hitRate(r), 0) / history.length) * 100)}%`
          : "sin datos todavía",
      }),
    },
    {
      name: "nivel_sugerido",
      description: "nivel recomendado para el siguiente reto",
      run: () => ({ nivel: suggestLevel(history) }),
    },
  ];
}
