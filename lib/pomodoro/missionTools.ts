import type { LlmTool } from "@/lib/llm/tools";
import { EXERCISES } from "./exercises";

export type MissionLog = { id: string; done: boolean };

export const MAX_MISSION_LOG = 24;

/** Los ejercicios cumplidos suman y los saltados restan. */
export function exerciseScores(log: MissionLog[]): Record<string, number> {
  const scores: Record<string, number> = {};
  for (const e of EXERCISES) scores[e.id] = 0;
  for (const m of log) {
    if (!(m.id in scores)) continue;
    scores[m.id] += m.done ? 1 : -1;
  }
  return scores;
}

/** Elige un ejercicio disponible: prefiere los que la persona suele cumplir y evita los saltados. */
export function pickExercise(log: MissionLog[], exclude: string[], rand: () => number = Math.random): string {
  const scores = exerciseScores(log);
  const pool = EXERCISES.filter((e) => !exclude.includes(e.id) && e.id !== "horizonte");
  const options = pool.length > 0 ? pool : EXERCISES.filter((e) => !exclude.includes(e.id));
  if (options.length === 0) return EXERCISES[0].id;
  const weights = options.map((e) => Math.max(0.25, 1 + scores[e.id]));
  let ticket = rand() * weights.reduce((a, b) => a + b, 0);
  for (let i = 0; i < options.length; i++) {
    ticket -= weights[i];
    if (ticket <= 0) return options[i].id;
  }
  return options[options.length - 1].id;
}

export function missionTools(log: MissionLog[], exclude: string[]): LlmTool[] {
  return [
    {
      name: "ver_historial",
      description: "misiones recientes y si la persona las cumplió",
      run: () => log.slice(-MAX_MISSION_LOG),
    },
    {
      name: "ver_ejercicios",
      description: "ejercicios que se pueden usar ahora, con su duración",
      run: () =>
        EXERCISES.filter((e) => !exclude.includes(e.id)).map((e) => ({ id: e.id, titulo: e.title, segundos: e.seconds })),
    },
    {
      name: "ver_preferencias",
      description: "puntaje de cada ejercicio: positivo si suele cumplirlo, negativo si lo salta",
      run: () => exerciseScores(log),
    },
  ];
}
