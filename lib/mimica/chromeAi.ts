import { checkModel, createModelSession, type AiStatus } from "@/lib/llm/chrome";
import { cleanPrompt } from "./promptText";
import { askWithTools } from "@/lib/llm/chrome";
import { LEVEL_HINT, fitsLevel, type Level } from "./adaptive";
import { mimicaTools } from "./gameTools";
import type { RoundResult } from "./adaptive";
import type { ToolCall } from "@/lib/llm/tools";

export type { AiStatus };

const SYSTEM =
  "Inventas retos cortos para un juego de mímicas. Responde en español y solo con JSON. El reto debe ser concreto y representable sin hablar. Sin explicación.";

export function checkChromeAi(): Promise<AiStatus> {
  return checkModel(SYSTEM);
}

export function createChromeAiSession(onProgress?: (ratio: number) => void) {
  return createModelSession(SYSTEM, onProgress);
}

export type Invented = { text: string; calls: ToolCall[] };

/** El modelo consulta resultados de la partida y propone un reto del nivel pedido. */
export async function inventAdaptivePrompt(
  session: LanguageModelSession,
  level: Level,
  history: RoundResult[],
  players: number,
  avoid: string[]
): Promise<Invented | null> {
  const tools = mimicaTools(history, players);
  const avoidText = avoid.length > 0 ? avoid.slice(-30).join("; ") : "ninguno";
  const { answer, calls } = await askWithTools(
    session,
    tools,
    `El siguiente reto debe ser de nivel ${level}: ${LEVEL_HINT[level]}. No repitas: ${avoidText}. Puedes usar nivel_sugerido y ver_resultados. Responde solo {"reto":"..."}.`
  );
  const raw = answer && typeof answer.reto === "string" ? answer.reto : null;
  const text = raw ? cleanPrompt(raw) : null;
  if (!text || !fitsLevel(text, level)) return null;
  return { text, calls };
}
