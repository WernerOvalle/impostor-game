// Mensajes de sistema comunes a todos los juegos (handshake host ⇄ mando).
// La identidad del mando (nombre + clientId) viaja en el `metadata` de la conexión,
// así el mando solo envía mensajes propios del juego.
import { hasExactKeys, isPlainObject, isValidClientId, sanitizeName } from "./sanitize";

export type RejectReason = "full" | "started" | "kicked" | "invalid";

export type WelcomeMessage = { type: "welcome"; playerId: string; name: string };
export type RejectMessage = { type: "reject"; reason: RejectReason };
/** Latido del host: permite al mando detectar rápido que la pantalla se cerró. */
export type PingMessage = { type: "ping" };
export type SystemMessage = WelcomeMessage | RejectMessage | PingMessage;

export const HEARTBEAT_INTERVAL_MS = 2000;
export const HEARTBEAT_TIMEOUT_MS = 7000;

export type JoinMetadata = { name: string; clientId: string };

const REJECT_REASONS: readonly RejectReason[] = ["full", "started", "kicked", "invalid"];

export const REJECT_TEXT: Record<RejectReason, string> = {
  full: "La sala está llena.",
  started: "La partida ya empezó. Espera a la siguiente.",
  kicked: "El anfitrión te expulsó de la sala.",
  invalid: "Datos de conexión inválidos.",
};

/** Valida el metadata que manda el teléfono al conectarse. */
export function parseJoinMetadata(raw: unknown): JoinMetadata | null {
  if (!isPlainObject(raw) || !hasExactKeys(raw, ["name", "clientId"])) return null;
  const name = sanitizeName(raw.name);
  if (!name || !isValidClientId(raw.clientId)) return null;
  return { name, clientId: raw.clientId };
}

/** Valida en el mando los mensajes de sistema que llegan del host. */
export function parseSystemMessage(raw: unknown): SystemMessage | null {
  if (!isPlainObject(raw)) return null;
  if (raw.type === "ping") return { type: "ping" };
  if (raw.type === "welcome" && typeof raw.playerId === "string" && typeof raw.name === "string") {
    return { type: "welcome", playerId: raw.playerId, name: sanitizeName(raw.name) };
  }
  if (raw.type === "reject" && REJECT_REASONS.includes(raw.reason as RejectReason)) {
    return { type: "reject", reason: raw.reason as RejectReason };
  }
  return null;
}
