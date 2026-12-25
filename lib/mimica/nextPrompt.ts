import { inventPrompt } from "./chromeAi";
import { nextLocalPrompt } from "./localPrompts";
import { cleanPrompt } from "./promptText";
import { rememberPrompt, wasUsed } from "./usedPrompts";

export type PromptSource = "chrome" | "local";

export type DrawnPrompt = {
  text: string;
  source: PromptSource;
};

/**
 * Saca un reto que no se haya usado.
 * Si hay sesión de Chrome, intenta inventarlo ahí; si falla o se repite, usa el generador local.
 */
export async function drawPrompt(
  used: Set<string>,
  session: LanguageModelSession | null
): Promise<DrawnPrompt> {
  if (session) {
    const avoid = Array.from(used).slice(-40);
    for (let attempt = 0; attempt < 4; attempt++) {
      try {
        const invented = await inventPrompt(session, avoid);
        const text = invented ? cleanPrompt(invented) : null;
        if (text && !wasUsed(used, text)) {
          rememberPrompt(used, text);
          return { text, source: "chrome" };
        }
      } catch {
        break;
      }
    }
  }

  const text = nextLocalPrompt(used);
  rememberPrompt(used, text);
  return { text, source: "local" };
}
