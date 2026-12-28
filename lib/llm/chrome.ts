import { askWithTimeout, runToolLoop, toolInstructions, type LlmTool, type ToolCall } from "./tools";

export type AiStatus = "checking" | "ready" | "downloadable" | "downloading" | "unavailable";

function factory(): LanguageModelFactory | null {
  return typeof LanguageModel !== "undefined" && LanguageModel ? LanguageModel : null;
}

function options(system: string): LanguageModelCreateOptions {
  return {
    expectedInputs: [{ type: "text", languages: ["es", "en"] }],
    expectedOutputs: [{ type: "text", languages: ["es"] }],
    initialPrompts: [{ role: "system", content: system }],
  };
}

export async function checkModel(system: string): Promise<AiStatus> {
  const lm = factory();
  if (!lm) return "unavailable";
  try {
    const a = await lm.availability(options(system));
    if (a === "available") return "ready";
    if (a === "downloadable" || a === "downloading") return a;
    return "unavailable";
  } catch {
    return "unavailable";
  }
}

/** Crea la sesión en el dispositivo. Si el modelo falta, Chrome lo descarga tras un clic. */
export async function createModelSession(system: string, onProgress?: (ratio: number) => void): Promise<LanguageModelSession | null> {
  const lm = factory();
  if (!lm) return null;
  try {
    return await lm.create({
      ...options(system),
      monitor(monitor) {
        monitor.addEventListener("downloadprogress", (event) => {
          const loaded = (event as Event & { loaded?: number }).loaded;
          if (typeof loaded === "number") onProgress?.(loaded);
        });
      },
    });
  } catch {
    return null;
  }
}

/** Pide una respuesta y deja que el modelo use las herramientas del juego. */
export async function askWithTools(
  session: LanguageModelSession,
  tools: LlmTool[],
  message: string
): Promise<{ answer: Record<string, unknown> | null; calls: ToolCall[] }> {
  const ask = askWithTimeout(session);
  return runToolLoop(ask, `${toolInstructions(tools)}\n\n${message}`, tools);
}
