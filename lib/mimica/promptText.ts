/** Normaliza un reto para comparar repeticiones: minúsculas, sin tildes ni signos. */
export function promptKey(text: string): string {
  return text
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .toLowerCase()
    .replace(/[^a-z0-9ñ\s]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

/** Limpia la respuesta del modelo o de la lista. Devuelve null si no sirve como reto. */
export function cleanPrompt(raw: string): string | null {
  let text = raw.trim();
  if (!text) return null;

  // Si el modelo devolvió JSON, tomar el campo reto.
  if (text.startsWith("{")) {
    try {
      const data = JSON.parse(text) as { reto?: unknown };
      if (typeof data.reto === "string") text = data.reto.trim();
      else return null;
    } catch {
      return null;
    }
  }

  text = text.split(/\r?\n/)[0] ?? "";
  text = text.replace(/^["'«»“”]+|["'«»“”]+$/g, "");
  text = text.replace(/^(reto|mímica|mimica)\s*[:\-–]\s*/i, "");
  text = text.replace(/\s+/g, " ").trim();
  text = text.replace(/[.!?]+$/g, "").trim();

  if (text.length < 2 || text.length > 60) return null;
  if (!/\p{L}/u.test(text)) return null;
  // Una sola línea corta: si trae explicación, se descarta.
  if (/[.!?]/.test(text)) return null;
  return text;
}
