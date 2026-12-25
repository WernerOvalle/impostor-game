import { promptKey } from "./promptText";

const STORAGE_KEY = "mimica-used-prompts";
const MAX_STORED = 800;

export function loadUsedPrompts(): Set<string> {
  if (typeof window === "undefined") return new Set();
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return new Set();
    const data = JSON.parse(raw) as unknown;
    if (!Array.isArray(data)) return new Set();
    return new Set(data.filter((item): item is string => typeof item === "string" && item.length > 0 && item.length <= 80));
  } catch {
    return new Set();
  }
}

export function rememberPrompt(used: Set<string>, text: string): void {
  const key = promptKey(text);
  if (!key) return;
  used.add(key);
  if (typeof window === "undefined") return;
  try {
    const list = Array.from(used);
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(list.slice(-MAX_STORED)));
  } catch {
    // Sin almacenamiento: la partida igual no repite en memoria.
  }
}

export function wasUsed(used: Set<string>, text: string): boolean {
  return used.has(promptKey(text));
}
