import { askWithTools } from "@/lib/llm/chrome";
import { EXERCISES } from "./exercises";
import { missionTools, pickExercise, type MissionLog } from "./missionTools";

export const POMODORO_SYSTEM =
  "Eliges la siguiente misión de descanso visual. Todas se hacen mirando a lo lejos. Responde en español y solo con JSON.";

/**
 * Si hay modelo, le deja consultar el historial y elegir un ejercicio disponible.
 * Si no, o si la respuesta no sirve, usa las preferencias guardadas.
 */
export async function chooseMission(
  session: LanguageModelSession | null,
  log: MissionLog[],
  exclude: string[]
): Promise<{ id: string; source: "chrome" | "local"; tools: string[] }> {
  if (session) {
    try {
      const { answer, calls } = await askWithTools(
        session,
        missionTools(log, exclude),
        'Elige un ejercicio de ver_ejercicios que la persona tenga más chance de cumplir. Responde solo {"id":"..."}.'
      );
      const id = answer && typeof answer.id === "string" ? answer.id : "";
      if (EXERCISES.some((e) => e.id === id) && !exclude.includes(id)) {
        return { id, source: "chrome", tools: calls.map((c) => c.name) };
      }
    } catch {
      // El modelo no respondió a tiempo: sigue la elección local.
    }
  }
  return { id: pickExercise(log, exclude), source: "local", tools: [] };
}
