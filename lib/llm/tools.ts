/** Herramienta que el modelo puede pedir. Lee datos reales del juego en el navegador. */
export type LlmTool = {
  name: string;
  description: string;
  run: () => unknown;
};

export type ToolCall = { name: string; result: unknown };

export const MAX_TOOL_CALLS = 2;

export function toolInstructions(tools: LlmTool[]): string {
  return [
    "Antes de responder puedes pedir datos del juego con estas herramientas:",
    ...tools.map((t) => `- ${t.name}: ${t.description}`),
    'Para usar una, responde solo {"tool":"nombre"}.',
    "Recibirás el resultado y podrás pedir otra o dar la respuesta final.",
  ].join("\n");
}

export function parseJsonObject(raw: string): Record<string, unknown> | null {
  const start = raw.indexOf("{");
  const end = raw.lastIndexOf("}");
  if (start < 0 || end <= start) return null;
  try {
    const data = JSON.parse(raw.slice(start, end + 1)) as unknown;
    return data && typeof data === "object" && !Array.isArray(data) ? (data as Record<string, unknown>) : null;
  } catch {
    return null;
  }
}

function runTool(tools: LlmTool[], name: string): unknown {
  const tool = tools.find((t) => t.name === name);
  if (!tool) return { error: `No existe la herramienta ${name}.` };
  try {
    return tool.run();
  } catch {
    return { error: "La herramienta falló." };
  }
}

/**
 * Si el modelo pide una herramienta, la ejecuta y le devuelve el resultado.
 * `ask` manda un mensaje y devuelve el texto del modelo.
 */
export async function runToolLoop(
  ask: (message: string) => Promise<string>,
  firstMessage: string,
  tools: LlmTool[]
): Promise<{ answer: Record<string, unknown> | null; calls: ToolCall[] }> {
  const calls: ToolCall[] = [];
  let message = firstMessage;
  for (let step = 0; step <= MAX_TOOL_CALLS; step++) {
    const reply = parseJsonObject(await ask(message));
    if (!reply) return { answer: null, calls };
    if (typeof reply.tool !== "string") return { answer: reply, calls };
    if (calls.length >= MAX_TOOL_CALLS) return { answer: null, calls };
    const result = runTool(tools, reply.tool);
    calls.push({ name: reply.tool, result });
    message = `Resultado de ${reply.tool}: ${JSON.stringify(result)}. Ahora responde con la respuesta final.`;
  }
  return { answer: null, calls };
}

/** Sesión del modelo con límite de tiempo, para que una respuesta lenta no frene el juego. */
export function askWithTimeout(session: LanguageModelSession, timeoutMs = 8000) {
  return async (message: string) => {
    let timer: ReturnType<typeof setTimeout> | undefined;
    try {
      return await Promise.race([
        session.prompt(message),
        new Promise<string>((_, reject) => {
          timer = setTimeout(() => reject(new Error("timeout")), timeoutMs);
        }),
      ]);
    } finally {
      clearTimeout(timer);
    }
  };
}
