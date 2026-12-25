import { cleanPrompt } from "./promptText";

export type AiStatus = "checking" | "ready" | "downloadable" | "downloading" | "unavailable";

const SESSION_OPTIONS = {
  expectedInputs: [{ type: "text" as const, languages: ["es", "en"] }],
  expectedOutputs: [{ type: "text" as const, languages: ["es"] }],
  initialPrompts: [
    {
      role: "system" as const,
      content:
        "Inventas retos cortos para un juego de mímicas. Responde en español. El reto debe ser concreto y representable sin hablar: un animal, un objeto, una profesión, una acción, un lugar o una situación. Entre 1 y 6 palabras. Sin explicación.",
    },
  ],
};

const RESPONSE_SCHEMA = {
  type: "object",
  properties: {
    reto: { type: "string" },
  },
  required: ["reto"],
  additionalProperties: false,
};

function hasLanguageModel(): boolean {
  return typeof LanguageModel !== "undefined" && !!LanguageModel;
}

export async function checkChromeAi(): Promise<AiStatus> {
  if (!hasLanguageModel()) return "unavailable";
  try {
    const availability = await LanguageModel!.availability(SESSION_OPTIONS);
    if (availability === "available") return "ready";
    if (availability === "downloadable") return "downloadable";
    if (availability === "downloading") return "downloading";
    return "unavailable";
  } catch {
    return "unavailable";
  }
}

/** Crea la sesión. Si el modelo aún no está, Chrome lo descarga (hace falta un clic previo). */
export async function createChromeAiSession(onProgress?: (ratio: number) => void): Promise<LanguageModelSession | null> {
  if (!hasLanguageModel()) return null;
  try {
    return await LanguageModel!.create({
      ...SESSION_OPTIONS,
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

export async function inventPrompt(session: LanguageModelSession, avoid: string[]): Promise<string | null> {
  const avoidText = avoid.length > 0 ? avoid.slice(-40).join("; ") : "ninguno";
  const raw = await session.prompt(
    `Inventa un reto de mímica nuevo y distinto. No repitas ninguno de estos: ${avoidText}. Devuelve solo el reto.`,
    { responseConstraint: RESPONSE_SCHEMA }
  );
  return cleanPrompt(raw);
}
