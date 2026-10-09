// Mensajes propios del Snake. El mando solo envía { type: "dir", dir }.
import { hasExactKeys, isPlainObject } from "@/lib/net/sanitize";
import { isDir, type Dir } from "./engine";
import { SNAKE_COLORS } from "./colors";

export type DirMessage = { type: "dir"; dir: Dir };

export type SnakePhase = "lobby" | "countdown" | "playing" | "ended";

/** Estado personal que el host envía a cada mando (solo cuando cambia). */
export type YouMessage = {
  type: "you";
  color: number; // índice en SNAKE_COLORS
  phase: SnakePhase;
  alive: boolean;
  score: number;
  place: number | null;
  winner: boolean;
};

/** Host: valida un mensaje del teléfono. Cualquier otra forma se descarta. */
export function parseDirMessage(raw: unknown): DirMessage | null {
  if (!isPlainObject(raw) || !hasExactKeys(raw, ["type", "dir"])) return null;
  if (raw.type !== "dir" || !isDir(raw.dir)) return null;
  return { type: "dir", dir: raw.dir };
}

const PHASES: readonly SnakePhase[] = ["lobby", "countdown", "playing", "ended"];
const isCount = (v: unknown, max: number) => typeof v === "number" && Number.isInteger(v) && v >= 0 && v <= max;

/** Mando: valida el estado personal que llega del host. */
export function parseYouMessage(raw: unknown): YouMessage | null {
  if (!isPlainObject(raw) || raw.type !== "you") return null;
  const { color, phase, alive, score, place, winner } = raw;
  if (!isCount(color, SNAKE_COLORS.length - 1)) return null;
  if (!PHASES.includes(phase as SnakePhase)) return null;
  if (typeof alive !== "boolean" || typeof winner !== "boolean") return null;
  if (!isCount(score, 100000)) return null;
  if (place !== null && !(isCount(place, 8) && (place as number) >= 1)) return null;
  return {
    type: "you",
    color: color as number,
    phase: phase as SnakePhase,
    alive,
    score: score as number,
    place: place as number | null,
    winner,
  };
}
