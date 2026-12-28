import { askWithTools } from "@/lib/llm/chrome";
import type { ToolCall } from "@/lib/llm/tools";
import { LEVEL_HINT, fitsLevel, localPromptForLevel, suggestLevel, type Level, type RoundResult } from "./adaptive";
import { inventAdaptivePrompt } from "./chromeAi";
import { mimicaTools } from "./gameTools";
import { nextLocalPrompt } from "./localPrompts";
import { cleanPrompt } from "./promptText";
import { rememberPrompt, wasUsed } from "./usedPrompts";

export type PromptSource = "chrome" | "local";

export type DrawnPrompt = {
  text: string;
  source: PromptSource;
  nivel: Level;
  /** Herramientas que el modelo usó para adaptar el reto. */
  tools: string[];
};

export async function drawPrompt(
  used: Set<string>,
  session: LanguageModelSession | null,
  history: RoundResult[],
  players: number
): Promise<DrawnPrompt> {
  const nivel = suggestLevel(history);
  if (session) {
    const avoid = Array.from(used).slice(-40);
    for (let attempt = 0; attempt < 3; attempt++) {
      try {
        const invented = await inventAdaptivePrompt(session, nivel, history, players, avoid);
        if (invented && !wasUsed(used, invented.text)) {
          rememberPrompt(used, invented.text);
          return { text: invented.text, source: "chrome", nivel, tools: invented.calls.map((c) => c.name) };
        }
      } catch {
        break;
      }
    }
  }

  const text = localPromptForLevel(nivel, used, wasUsed, () => nextLocalPrompt(used));
  rememberPrompt(used, text);
  return { text, source: "local", nivel, tools: [] };
}

/** Usado por las pruebas: comprueba que el modelo puede llamar herramientas con una sesión de prueba. */
export async function probeTools(session: LanguageModelSession, history: RoundResult[], players: number) {
  return askWithTools(session, mimicaTools(history, players), "Llama a nivel_sugerido.");
}

export function acceptModelPrompt(raw: string, level: Level): string | null {
  const text = cleanPrompt(raw);
  return text && fitsLevel(text, level) ? text : null;
}

export { LEVEL_HINT };
export type { ToolCall };
