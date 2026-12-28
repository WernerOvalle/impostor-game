import { PRESETS, type GameEvent, type Session } from "./engine";

export const DAILY_GOAL = 4;

export type Progress = {
  xp: number;
  focuses: number;
  missions: number;
  perfectBreaks: number;
  sets: number;
  bestCombo: number;
  day: string;
  dayFocuses: number;
  dayMissions: number;
  lastDay: string;
  dayStreak: number;
  bestDayStreak: number;
  sound: boolean;
  voice: boolean;
};

export const EMPTY_PROGRESS: Progress = {
  xp: 0,
  focuses: 0,
  missions: 0,
  perfectBreaks: 0,
  sets: 0,
  bestCombo: 0,
  day: "",
  dayFocuses: 0,
  dayMissions: 0,
  lastDay: "",
  dayStreak: 0,
  bestDayStreak: 0,
  sound: true,
  voice: true,
};

export const LEVELS = [
  { xp: 0, name: "Semilla", emoji: "🌱" },
  { xp: 500, name: "Brote", emoji: "🌿" },
  { xp: 1500, name: "Explorador", emoji: "🧭" },
  { xp: 3500, name: "Vigía", emoji: "🔭" },
  { xp: 7000, name: "Halcón", emoji: "🦅" },
  { xp: 12000, name: "Leyenda del horizonte", emoji: "🏆" },
];

export function levelFor(xp: number) {
  let i = 0;
  while (i + 1 < LEVELS.length && xp >= LEVELS[i + 1].xp) i++;
  const level = LEVELS[i];
  const next = LEVELS[i + 1] ?? null;
  const ratio = next ? (xp - level.xp) / (next.xp - level.xp) : 1;
  return { number: i + 1, ...level, next, ratio };
}

export type Achievement = { id: string; emoji: string; title: string; goal: string; unlocked: (p: Progress) => boolean };

export const ACHIEVEMENTS: Achievement[] = [
  { id: "first-focus", emoji: "🍅", title: "Primer pomodoro", goal: "Completa un pomodoro", unlocked: (p) => p.focuses >= 1 },
  { id: "first-look", emoji: "👀", title: "Primera mirada", goal: "Cumple una misión de visión", unlocked: (p) => p.missions >= 1 },
  { id: "perfect", emoji: "✨", title: "Vista de lince", goal: "Logra un descanso perfecto", unlocked: (p) => p.perfectBreaks >= 1 },
  { id: "set", emoji: "🧺", title: "Cosecha completa", goal: "Completa 4 pomodoros seguidos", unlocked: (p) => p.sets >= 1 },
  { id: "combo", emoji: "🔥", title: "En racha", goal: "Alcanza un combo de 3", unlocked: (p) => p.bestCombo >= 3 },
  { id: "looker", emoji: "🏔️", title: "Ojos de montaña", goal: "Cumple 20 misiones", unlocked: (p) => p.missions >= 20 },
  { id: "streak", emoji: "📅", title: "Constancia", goal: "Juega 3 días seguidos", unlocked: (p) => p.bestDayStreak >= 3 },
  { id: "veteran", emoji: "🥇", title: "Veterano", goal: "Completa 25 pomodoros", unlocked: (p) => p.focuses >= 25 },
];

export function dayKey(now: number): string {
  const d = new Date(now);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

function yesterdayKey(now: number): string {
  const d = new Date(now);
  d.setDate(d.getDate() - 1);
  return dayKey(d.getTime());
}

/** Pone en cero los contadores diarios si cambió el día. */
export function rollDay(p: Progress, now: number): Progress {
  const today = dayKey(now);
  const alive = p.lastDay === today || p.lastDay === yesterdayKey(now);
  const dayStreak = alive ? p.dayStreak : 0;
  if (p.day === today && dayStreak === p.dayStreak) return p;
  return p.day === today ? { ...p, dayStreak } : { ...p, day: today, dayFocuses: 0, dayMissions: 0, dayStreak };
}

export function applyEvents(p: Progress, events: GameEvent[], combo: number, now: number): Progress {
  const rewards = events.filter((e): e is Extract<GameEvent, { type: "reward" }> => e.type === "reward");
  if (rewards.length === 0) return p;
  const next = { ...rollDay(p, now) };
  for (const { kind, reward } of rewards) {
    next.xp += reward.points;
    if (kind === "focus") {
      next.focuses++;
      next.dayFocuses++;
      if (next.lastDay !== next.day) {
        next.dayStreak = next.lastDay === yesterdayKey(now) ? next.dayStreak + 1 : 1;
        next.lastDay = next.day;
        next.bestDayStreak = Math.max(next.bestDayStreak, next.dayStreak);
      }
    } else if (kind === "mission") {
      next.missions++;
      next.dayMissions++;
    } else if (kind === "perfect") next.perfectBreaks++;
    else if (kind === "set") next.sets++;
  }
  next.bestCombo = Math.max(next.bestCombo, combo);
  return next;
}

const PROGRESS_KEY = "pomodoro:progress";
const SESSION_KEY = "pomodoro:session";

function read(key: string): unknown {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as unknown) : null;
  } catch {
    return null;
  }
}

function write(key: string, value: unknown) {
  try {
    if (value === null) localStorage.removeItem(key);
    else localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Sin almacenamiento: la partida sigue en memoria.
  }
}

export function loadProgress(now: number): Progress {
  const data = read(PROGRESS_KEY);
  const p: Progress = { ...EMPTY_PROGRESS };
  if (data && typeof data === "object") {
    const src = data as Record<string, unknown>;
    for (const key of Object.keys(EMPTY_PROGRESS) as (keyof Progress)[]) {
      const v = src[key];
      if (typeof v !== typeof EMPTY_PROGRESS[key]) continue;
      if (typeof v === "number" && (!Number.isFinite(v) || v < 0)) continue;
      (p as Record<string, unknown>)[key] = v;
    }
  }
  return rollDay(p, now);
}

export function saveProgress(p: Progress) {
  write(PROGRESS_KEY, p);
}

export function loadSession(): Session | null {
  const s = read(SESSION_KEY) as Session | null;
  if (!s || typeof s !== "object") return null;
  const valid =
    PRESETS.some((p) => p.id === s.presetId) &&
    ["focus", "focusDone", "break", "breakDone"].includes(s.phase) &&
    ["ready", "countdown", "active", "confirm"].includes(s.stage) &&
    s.clock &&
    typeof s.clock.total === "number" &&
    typeof s.clock.left === "number" &&
    Array.isArray(s.missions) &&
    Array.isArray(s.rewards) &&
    Array.isArray(s.seen) &&
    typeof s.focuses === "number" &&
    typeof s.score === "number";
  return valid ? s : null;
}

export function saveSession(s: Session | null) {
  write(SESSION_KEY, s);
}
