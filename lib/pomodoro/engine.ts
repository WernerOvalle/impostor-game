import { EXERCISES, getExercise } from "./exercises";

export type PresetId = "classic" | "light" | "trial";

export type Preset = {
  id: PresetId;
  label: string;
  focus: number;
  shortBreak: number;
  longBreak: number;
  shortMissions: number;
  longMissions: number;
  /** Multiplica la duración de los ejercicios. */
  exerciseScale: number;
  countdown: number;
  pointScale: number;
  /** Si los puntos cuentan para el progreso guardado. */
  ranked: boolean;
};

export const SET_SIZE = 4;

export const PRESETS: Preset[] = [
  {
    id: "classic",
    label: "Clásico",
    focus: 25 * 60,
    shortBreak: 5 * 60,
    longBreak: 15 * 60,
    shortMissions: 3,
    longMissions: 5,
    exerciseScale: 1,
    countdown: 3,
    pointScale: 1,
    ranked: true,
  },
  {
    id: "light",
    label: "Ligero",
    focus: 15 * 60,
    shortBreak: 3 * 60,
    longBreak: 10 * 60,
    shortMissions: 2,
    longMissions: 4,
    exerciseScale: 1,
    countdown: 3,
    pointScale: 0.6,
    ranked: true,
  },
  {
    id: "trial",
    label: "Prueba",
    focus: 10,
    shortBreak: 60,
    longBreak: 90,
    shortMissions: 2,
    longMissions: 3,
    exerciseScale: 0.2,
    countdown: 2,
    pointScale: 1,
    ranked: false,
  },
];

export const POINTS = {
  focus: 100,
  perfectShort: 50,
  perfectLong: 100,
  fullSet: 150,
};

export const MAX_TASK = 60;

export function getPreset(id: string): Preset {
  return PRESETS.find((p) => p.id === id) ?? PRESETS[0];
}

export type Phase = "focus" | "focusDone" | "break" | "breakDone";
export type MissionStage = "ready" | "countdown" | "active" | "confirm";

export type Mission = {
  exerciseId: string;
  seconds: number;
  status: "pending" | "done" | "skipped";
};

/** Reloj que puede pausarse. Corriendo usa `endsAt`; pausado, `left`. */
export type Clock = { total: number; left: number; endsAt: number | null };

export type Reward = { label: string; points: number };

export type Session = {
  presetId: PresetId;
  task: string;
  phase: Phase;
  /** Pomodoros completados en esta partida. */
  focuses: number;
  clock: Clock;
  longBreak: boolean;
  missions: Mission[];
  stage: MissionStage;
  missionClock: Clock | null;
  cuesFired: number;
  score: number;
  combo: number;
  bestCombo: number;
  missionsDone: number;
  perfectBreaks: number;
  focusSeconds: number;
  rewards: Reward[];
  seen: string[];
};

export type GameEvent =
  | { type: "focusDone" }
  | { type: "missionStart"; mission: Mission }
  | { type: "cue"; text: string }
  | { type: "missionEnd" }
  | { type: "breakDone" }
  | { type: "reward"; reward: Reward; kind: RewardKind };

export type RewardKind = "focus" | "mission" | "perfect" | "set";

export type Step = { session: Session; events: GameEvent[] };

type Rng = () => number;

const ok = (session: Session, events: GameEvent[] = []): Step => ({ session, events });

function startClock(ms: number, now: number): Clock {
  return { total: ms, left: ms, endsAt: now + ms };
}

export function timeLeft(clock: Clock, now: number): number {
  return clock.endsAt === null ? clock.left : Math.max(0, clock.endsAt - now);
}

function pauseClock(clock: Clock, now: number): Clock {
  return { ...clock, left: timeLeft(clock, now), endsAt: null };
}

function resumeClock(clock: Clock, now: number): Clock {
  return { ...clock, endsAt: now + clock.left };
}

export function isPaused(s: Session): boolean {
  return (s.phase === "focus" || s.phase === "break") && s.clock.endsAt === null;
}

export function multiplier(combo: number): number {
  return 1 + 0.25 * Math.min(combo, 4);
}

/** Posición (1 a 4) del pomodoro en curso o recién terminado. */
export function cycleIndex(s: Session): number {
  const n = s.phase === "focus" ? s.focuses : s.focuses - 1;
  return (Math.max(0, n) % SET_SIZE) + 1;
}

export function currentMission(s: Session): Mission | null {
  return s.missions.find((m) => m.status === "pending") ?? null;
}

function makeMission(preset: Preset, exclude: string[], rng: Rng): Mission {
  let pool = EXERCISES.filter((e) => !exclude.includes(e.id));
  if (pool.length === 0) pool = EXERCISES;
  const ex = pool[Math.floor(rng() * pool.length)];
  return {
    exerciseId: ex.id,
    seconds: Math.max(4, Math.round(ex.seconds * preset.exerciseScale)),
    status: "pending",
  };
}

function dealMissions(preset: Preset, long: boolean, seen: string[], rng: Rng): { missions: Mission[]; seen: string[] } {
  const count = long ? preset.longMissions : preset.shortMissions;
  const base = EXERCISES[0];
  const missions: Mission[] = [
    { exerciseId: base.id, seconds: Math.max(4, Math.round(base.seconds * preset.exerciseScale)), status: "pending" },
  ];
  let history = [...seen];
  for (let i = 1; i < count; i++) {
    const inBreak = missions.map((m) => m.exerciseId);
    if (EXERCISES.every((e) => history.includes(e.id) || inBreak.includes(e.id))) history = [];
    const m = makeMission(preset, [...history, ...inBreak], rng);
    missions.push(m);
    history.push(m.exerciseId);
  }
  return { missions, seen: history };
}

function award(s: Session, kind: RewardKind, label: string, base: number, events: GameEvent[]): Session {
  const preset = getPreset(s.presetId);
  const points = Math.round(base * preset.pointScale * multiplier(s.combo));
  const reward = { label, points };
  events.push({ type: "reward", reward, kind });
  return { ...s, score: s.score + points, rewards: [...s.rewards, reward].slice(-30) };
}

function beginFocus(s: Session, now: number, rng: Rng): Session {
  const preset = getPreset(s.presetId);
  const longBreak = (s.focuses + 1) % SET_SIZE === 0;
  const { missions, seen } = dealMissions(preset, longBreak, s.seen, rng);
  return {
    ...s,
    phase: "focus",
    clock: startClock(preset.focus * 1000, now),
    longBreak,
    missions,
    seen,
    stage: "ready",
    missionClock: null,
    cuesFired: 0,
  };
}

export function createSession(presetId: PresetId, task: string, now: number, rng: Rng = Math.random): Session {
  const base: Session = {
    presetId,
    task: task.trim().slice(0, MAX_TASK),
    phase: "focus",
    focuses: 0,
    clock: startClock(0, now),
    longBreak: false,
    missions: [],
    stage: "ready",
    missionClock: null,
    cuesFired: 0,
    score: 0,
    combo: 0,
    bestCombo: 0,
    missionsDone: 0,
    perfectBreaks: 0,
    focusSeconds: 0,
    rewards: [],
    seen: [],
  };
  return beginFocus(base, now, rng);
}

export function cueInterval(s: Session, mission: Mission): number | null {
  const ex = getExercise(mission.exerciseId);
  if (!ex.cueEvery) return null;
  return Math.max(1, Math.round(ex.cueEvery * getPreset(s.presetId).exerciseScale)) * 1000;
}

function closeBreak(s: Session, events: GameEvent[]): Session {
  const perfect = s.missions.length > 0 && s.missions.every((m) => m.status === "done");
  let next: Session = {
    ...s,
    phase: "breakDone",
    clock: { ...s.clock, left: 0, endsAt: null },
    missions: s.missions.map((m) => (m.status === "pending" ? { ...m, status: "skipped" } : m)),
    stage: "ready",
    missionClock: null,
    cuesFired: 0,
  };
  if (perfect) {
    next = award(next, "perfect", "Descanso perfecto", s.longBreak ? POINTS.perfectLong : POINTS.perfectShort, events);
    const combo = next.combo + 1;
    next = { ...next, combo, bestCombo: Math.max(next.bestCombo, combo), perfectBreaks: next.perfectBreaks + 1 };
  } else {
    next = { ...next, combo: 0 };
  }
  events.push({ type: "breakDone" });
  return next;
}

export function tick(s: Session, now: number): Step {
  if (s.clock.endsAt === null) return ok(s);
  const events: GameEvent[] = [];
  let next = s;

  if (s.phase === "focus") {
    if (timeLeft(s.clock, now) > 0) return ok(s);
    const preset = getPreset(s.presetId);
    next = {
      ...s,
      phase: "focusDone",
      clock: { ...s.clock, left: 0, endsAt: null },
      focuses: s.focuses + 1,
      focusSeconds: s.focusSeconds + preset.focus,
    };
    next = award(next, "focus", "Pomodoro completado", POINTS.focus, events);
    if (next.focuses % SET_SIZE === 0) next = award(next, "set", "Ronda de 4 pomodoros", POINTS.fullSet, events);
    events.push({ type: "focusDone" });
    return ok(next, events);
  }

  if (s.phase !== "break") return ok(s);

  const mission = currentMission(s);
  if (mission && s.missionClock) {
    if (s.stage === "countdown" && timeLeft(s.missionClock, now) === 0) {
      const startedAt = s.missionClock.endsAt ?? now;
      next = { ...s, stage: "active", missionClock: startClock(mission.seconds * 1000, startedAt), cuesFired: 0 };
      events.push({ type: "missionStart", mission });
    }
    if (next.stage === "active" && next.missionClock) {
      const left = timeLeft(next.missionClock, now);
      const every = cueInterval(next, mission);
      if (left === 0) {
        next = { ...next, stage: "confirm", missionClock: null };
        events.push({ type: "missionEnd" });
      } else if (every) {
        const due = Math.floor((next.missionClock.total - left) / every);
        if (due > next.cuesFired) {
          const cues = getExercise(mission.exerciseId).cues ?? [];
          next = { ...next, cuesFired: due };
          events.push({ type: "cue", text: cues[(due - 1) % Math.max(1, cues.length)] ?? "" });
        }
      }
    }
  }

  // Una misión en curso o por confirmar se respeta aunque se acabe el descanso.
  if (timeLeft(next.clock, now) === 0 && next.stage === "ready") next = closeBreak(next, events);
  return ok(next, events);
}

export function togglePause(s: Session, now: number): Step {
  if (s.phase !== "focus" && s.phase !== "break") return ok(s);
  const fn = isPaused(s) ? resumeClock : pauseClock;
  return ok({ ...s, clock: fn(s.clock, now), missionClock: s.missionClock ? fn(s.missionClock, now) : null });
}

export function startBreak(s: Session, now: number): Step {
  if (s.phase !== "focusDone") return ok(s);
  const preset = getPreset(s.presetId);
  const seconds = s.longBreak ? preset.longBreak : preset.shortBreak;
  return ok({ ...s, phase: "break", clock: startClock(seconds * 1000, now), stage: "ready" });
}

export function canStartMission(s: Session, now: number): boolean {
  const m = currentMission(s);
  if (s.phase !== "break" || s.stage !== "ready" || !m || isPaused(s)) return false;
  return timeLeft(s.clock, now) >= (m.seconds + getPreset(s.presetId).countdown) * 1000;
}

export function startMission(s: Session, now: number): Step {
  if (!canStartMission(s, now)) return ok(s);
  return ok({
    ...s,
    stage: "countdown",
    missionClock: startClock(getPreset(s.presetId).countdown * 1000, now),
    cuesFired: 0,
  });
}

function settleMission(s: Session, status: "done" | "skipped"): Session {
  const idx = s.missions.findIndex((m) => m.status === "pending");
  const missions = s.missions.map((m, i) => (i === idx ? { ...m, status } : m));
  return { ...s, missions, stage: "ready", missionClock: null, cuesFired: 0 };
}

export function confirmMission(s: Session, now: number): Step {
  const m = currentMission(s);
  if (s.phase !== "break" || s.stage !== "confirm" || !m) return ok(s);
  const ex = getExercise(m.exerciseId);
  const events: GameEvent[] = [];
  let next = settleMission(s, "done");
  next = award({ ...next, missionsDone: next.missionsDone + 1 }, "mission", ex.title, ex.points, events);
  if (timeLeft(next.clock, now) === 0) next = closeBreak(next, events);
  return ok(next, events);
}

export function skipMission(s: Session, now: number): Step {
  if (s.phase !== "break" || !currentMission(s)) return ok(s);
  const events: GameEvent[] = [];
  let next: Session = { ...settleMission(s, "skipped"), combo: 0 };
  if (timeLeft(next.clock, now) === 0) next = closeBreak(next, events);
  return ok(next, events);
}


/** Cambia un ejercicio pendiente por otro, sin tocar los ya cumplidos. */
export function setPendingExercise(s: Session, index: number, exerciseId: string): Step {
  if (s.phase !== "focus" && s.phase !== "focusDone" && s.phase !== "break") return ok(s);
  const mission = s.missions[index];
  if (!mission || mission.status !== "pending") return ok(s);
  const ex = getExercise(exerciseId);
  const seconds = Math.max(4, Math.round(ex.seconds * getPreset(s.presetId).exerciseScale));
  return ok({
    ...s,
    missions: s.missions.map((m, i) => (i === index ? { ...m, exerciseId: ex.id, seconds } : m)),
  });
}

export function swapMission(s: Session, rng: Rng = Math.random): Step {
  if (s.phase !== "break" || s.stage !== "ready") return ok(s);
  const idx = s.missions.findIndex((m) => m.status === "pending");
  if (idx < 0) return ok(s);
  const replacement = makeMission(getPreset(s.presetId), s.missions.map((m) => m.exerciseId), rng);
  return ok({ ...s, missions: s.missions.map((m, i) => (i === idx ? replacement : m)) });
}

export function endBreak(s: Session): Step {
  if (s.phase !== "break" && s.phase !== "focusDone") return ok(s);
  const events: GameEvent[] = [];
  const next = closeBreak(s, events);
  return ok(next, events);
}

export function nextFocus(s: Session, now: number, rng: Rng = Math.random): Step {
  if (s.phase !== "breakDone") return ok(s);
  return ok(beginFocus(s, now, rng));
}

export function formatTime(ms: number): string {
  const total = Math.ceil(Math.max(0, ms) / 1000);
  const m = String(Math.floor(total / 60)).padStart(2, "0");
  const sec = String(total % 60).padStart(2, "0");
  return `${m}:${sec}`;
}
