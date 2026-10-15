// Impostor en modo "cada quien su teléfono": protocolo, validación y conteo de votos.
// Lógica pura (sin React ni red). El anfitrión es la única autoridad.
import { hasExactKeys, isPlainObject, sanitizeName } from "../net/sanitize";

export const MIN_PLAYERS = 3;
export const MAX_PLAYERS = 12;
export const DEBATE_SECONDS = 180;

export type OnlinePhase = "lobby" | "playing" | "voting" | "result";

/** Lo único que envía un teléfono: su voto, por número de asiento de la ronda. */
export type VoteMessage = { type: "vote"; seat: number };

type RoleInfo = { seat: number; isImpostor: boolean; word: string | null };

export type LobbyState = { type: "state"; phase: "lobby"; players: string[] };
export type PlayingState = {
  type: "state";
  phase: "playing";
  players: string[];
  secondsLeft: number;
  paused: boolean; // el anfitrión pausó el reloj
} & RoleInfo;
export type VotingState = {
  type: "state";
  phase: "voting";
  players: string[];
  myVote: number | null;
  votedCount: number;
  voterCount: number;
} & RoleInfo;
export type ResultState = {
  type: "state";
  phase: "result";
  players: string[];
  votes: number[]; // votos recibidos por asiento
  mostVoted: number | null; // null = empate o sin votos
  caught: boolean; // el más votado era impostor
  impostors: number[]; // asientos de los impostores
  secretWord: string;
  category: string;
} & RoleInfo;

export type OnlineState = LobbyState | PlayingState | VotingState | ResultState;

export type Verdict = { votes: number[]; mostVoted: number | null; caught: boolean };

/**
 * Cuenta votos. Ganan los civiles solo si el más votado (sin empate) es impostor;
 * con empate, sin votos o si el más votado es civil, ganan los impostores.
 */
export function tallyVotes(targets: Iterable<number>, seatCount: number, impostorSeats: ReadonlySet<number>): Verdict {
  const votes = Array.from({ length: seatCount }, () => 0);
  for (const t of targets) if (Number.isInteger(t) && t >= 0 && t < seatCount) votes[t] += 1;
  const max = Math.max(0, ...votes);
  const top = votes.flatMap((v, i) => (v === max && max > 0 ? [i] : []));
  const mostVoted = top.length === 1 ? top[0] : null;
  return { votes, mostVoted, caught: mostVoted !== null && impostorSeats.has(mostVoted) };
}

/** Anfitrión: valida la forma del voto. Las reglas de la ronda (fase, asiento propio, doble voto) se revisan aparte. */
export function parseVoteMessage(raw: unknown): VoteMessage | null {
  if (!isPlainObject(raw) || !hasExactKeys(raw, ["type", "seat"])) return null;
  if (raw.type !== "vote") return null;
  const seat = raw.seat;
  if (typeof seat !== "number" || !Number.isInteger(seat) || seat < 0 || seat >= MAX_PLAYERS) return null;
  return { type: "vote", seat };
}

/** Si dos jugadores se llaman igual, agrega " 2", " 3"… para poder distinguirlos al votar. */
export function dedupeNames(names: string[]): string[] {
  const seen = new Map<string, number>();
  return names.map((n) => {
    const count = (seen.get(n) ?? 0) + 1;
    seen.set(n, count);
    return count === 1 ? n : `${n} ${count}`;
  });
}

// ── Validación en el teléfono de lo que manda el anfitrión ──

const isInt = (v: unknown, min: number, max: number): v is number =>
  typeof v === "number" && Number.isInteger(v) && v >= min && v <= max;

function parseNames(raw: unknown): string[] | null {
  if (!Array.isArray(raw) || raw.length > MAX_PLAYERS) return null;
  const names = raw.map((n) => sanitizeName(n));
  return names.every((n) => n.length > 0) ? names : null;
}

function parseText(raw: unknown, max = 40): string | null {
  if (typeof raw !== "string" || raw.length === 0 || raw.length > max) return null;
  return raw;
}

function parseRole(raw: Record<string, unknown>, playerCount: number): RoleInfo | null {
  if (!isInt(raw.seat, 0, playerCount - 1) || typeof raw.isImpostor !== "boolean") return null;
  if (raw.isImpostor) return raw.word === null ? { seat: raw.seat, isImpostor: true, word: null } : null;
  const word = parseText(raw.word);
  return word ? { seat: raw.seat, isImpostor: false, word } : null;
}

export function parseOnlineState(raw: unknown): OnlineState | null {
  if (!isPlainObject(raw) || raw.type !== "state") return null;
  const players = parseNames(raw.players);
  if (!players) return null;
  if (raw.phase === "lobby") return { type: "state", phase: "lobby", players };

  const role = parseRole(raw, players.length);
  if (!role) return null;
  const n = players.length;

  if (raw.phase === "playing") {
    if (!isInt(raw.secondsLeft, 0, DEBATE_SECONDS) || typeof raw.paused !== "boolean") return null;
    return { type: "state", phase: "playing", players, secondsLeft: raw.secondsLeft, paused: raw.paused, ...role };
  }
  if (raw.phase === "voting") {
    if (raw.myVote !== null && !isInt(raw.myVote, 0, n - 1)) return null;
    if (!isInt(raw.voterCount, 0, n) || !isInt(raw.votedCount, 0, raw.voterCount)) return null;
    return {
      type: "state",
      phase: "voting",
      players,
      myVote: raw.myVote as number | null,
      votedCount: raw.votedCount,
      voterCount: raw.voterCount,
      ...role,
    };
  }
  if (raw.phase === "result") {
    const votes = raw.votes;
    const impostors = raw.impostors;
    if (!Array.isArray(votes) || votes.length !== n || !votes.every((v) => isInt(v, 0, n))) return null;
    if (!Array.isArray(impostors) || impostors.length === 0 || !impostors.every((s) => isInt(s, 0, n - 1))) return null;
    if (raw.mostVoted !== null && !isInt(raw.mostVoted, 0, n - 1)) return null;
    if (typeof raw.caught !== "boolean") return null;
    const secretWord = parseText(raw.secretWord);
    const category = parseText(raw.category);
    if (!secretWord || !category) return null;
    return {
      type: "state",
      phase: "result",
      players,
      votes: votes as number[],
      mostVoted: raw.mostVoted as number | null,
      caught: raw.caught,
      impostors: impostors as number[],
      secretWord,
      category,
      ...role,
    };
  }
  return null;
}
