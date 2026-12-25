// Motor del Snake multijugador. Lógica pura (sin React ni red): el host es la
// única autoridad y llama a `step()` en cada tick.
// El tablero es toroidal: al salir por un borde se reaparece por el opuesto.

export type Dir = "up" | "down" | "left" | "right";
export const DIRS: readonly Dir[] = ["up", "down", "left", "right"];

export type Point = { x: number; y: number };

export type Snake = {
  id: string;
  body: Point[]; // body[0] = cabeza
  dir: Dir;
  queue: Dir[]; // giros pendientes (máx. 2) para no perder pulsaciones rápidas
  alive: boolean;
  score: number;
  diedAt: number | null; // tick de la muerte
};

export type GameState = {
  width: number;
  height: number;
  tick: number;
  snakes: Snake[];
  food: Point[];
  over: boolean;
  winnerId: string | null; // null con la partida en curso o si hubo empate
};

export type StepResult = { ate: string[]; died: string[]; ended: boolean };

export type RankEntry = { id: string; place: number; score: number; alive: boolean };

export const GRID_WIDTH = 48;
export const GRID_HEIGHT = 27;
export const TICK_MS = 125; // ~8 ticks por segundo
const START_LENGTH = 3;
const MAX_QUEUE = 2;

const DELTA: Record<Dir, Point> = {
  up: { x: 0, y: -1 },
  down: { x: 0, y: 1 },
  left: { x: -1, y: 0 },
  right: { x: 1, y: 0 },
};

const OPPOSITE: Record<Dir, Dir> = { up: "down", down: "up", left: "right", right: "left" };

const key = (p: Point) => p.y * 1000 + p.x;

export function createGame(
  ids: string[],
  width = GRID_WIDTH,
  height = GRID_HEIGHT,
  rand: () => number = Math.random
): GameState {
  // Mitad de las serpientes a la izquierda mirando a la derecha, mitad a la derecha mirando a la izquierda.
  const leftCount = Math.ceil(ids.length / 2);
  const rightCount = ids.length - leftCount;
  const snakes: Snake[] = ids.map((id, i) => {
    const left = i < leftCount;
    const index = left ? i : i - leftCount;
    const count = left ? leftCount : rightCount;
    const y = Math.round(((index + 1) * height) / (count + 1));
    const headX = left ? 5 + START_LENGTH : width - 6 - START_LENGTH;
    const step = left ? -1 : 1;
    const body = Array.from({ length: START_LENGTH }, (_, k) => ({ x: headX + k * step, y }));
    return { id, body, dir: left ? "right" : "left", queue: [], alive: true, score: 0, diedAt: null };
  });

  const state: GameState = { width, height, tick: 0, snakes, food: [], over: false, winnerId: null };
  refillFood(state, rand);
  return state;
}

/** Encola un giro. Ignora repeticiones y giros de 180° respecto a la última dirección prevista. */
export function queueDirection(state: GameState, id: string, dir: Dir): void {
  const snake = state.snakes.find((s) => s.id === id);
  if (!snake || !snake.alive || state.over) return;
  const last = snake.queue.length > 0 ? snake.queue[snake.queue.length - 1] : snake.dir;
  if (dir === last || dir === OPPOSITE[last]) return;
  if (snake.queue.length >= MAX_QUEUE) return;
  snake.queue.push(dir);
}

export function step(state: GameState, rand: () => number = Math.random): StepResult {
  const result: StepResult = { ate: [], died: [], ended: false };
  if (state.over) return result;
  state.tick += 1;

  const alive = state.snakes.filter((s) => s.alive);
  const foodKeys = new Set(state.food.map(key));
  const eaten = new Set<number>();

  // 1) Mover todas las serpientes a la vez.
  for (const s of alive) {
    const next = s.queue.shift();
    if (next && next !== OPPOSITE[s.dir]) s.dir = next;
    const head = s.body[0];
    const d = DELTA[s.dir];
    // Módulo con ajuste: un índice negativo reaparece por el borde contrario.
    const newHead = {
      x: (((head.x + d.x) % state.width) + state.width) % state.width,
      y: (((head.y + d.y) % state.height) + state.height) % state.height,
    };
    s.body.unshift(newHead);
    const k = key(newHead);
    if (foodKeys.has(k)) {
      eaten.add(k);
      s.score += 1;
      result.ate.push(s.id); // crece: no se quita la cola
    } else {
      s.body.pop();
    }
  }

  // 2) Colisiones, calculadas sobre las posiciones ya movidas.
  const bodyCells = new Set<number>();
  const headCount = new Map<number, number>();
  for (const s of alive) {
    for (let i = 1; i < s.body.length; i++) bodyCells.add(key(s.body[i]));
    const hk = key(s.body[0]);
    headCount.set(hk, (headCount.get(hk) ?? 0) + 1);
  }
  const dead: Snake[] = [];
  for (const s of alive) {
    const h = s.body[0];
    const hk = key(h);
    // Cuerpo (propio o ajeno) o cabeza con cabeza (mueren ambos). Las paredes se atraviesan.
    if (bodyCells.has(hk) || (headCount.get(hk) ?? 0) > 1) dead.push(s);
  }
  for (const s of dead) {
    s.alive = false;
    s.diedAt = state.tick;
    s.queue = [];
    result.died.push(s.id);
  }

  // 3) Comida.
  if (eaten.size > 0) {
    state.food = state.food.filter((f) => !eaten.has(key(f)));
  }
  refillFood(state, rand);

  // 4) Fin: gana el último vivo; si mueren todos a la vez, empate.
  const survivors = state.snakes.filter((s) => s.alive);
  if (survivors.length <= 1 && state.snakes.length > 1) {
    state.over = true;
    state.winnerId = survivors[0]?.id ?? null;
    result.ended = true;
  }
  return result;
}

function targetFood(state: GameState): number {
  return 1 + Math.ceil(state.snakes.length / 2);
}

function refillFood(state: GameState, rand: () => number): void {
  const occupied = new Set<number>(state.food.map(key));
  for (const s of state.snakes) if (s.alive) for (const p of s.body) occupied.add(key(p));
  const total = state.width * state.height;
  while (state.food.length < targetFood(state) && occupied.size < total) {
    let p: Point | null = null;
    for (let tries = 0; tries < 50 && !p; tries++) {
      const c = { x: Math.floor(rand() * state.width), y: Math.floor(rand() * state.height) };
      if (!occupied.has(key(c))) p = c;
    }
    if (!p) {
      // Tablero casi lleno: buscar la primera celda libre.
      for (let i = 0; i < total && !p; i++) {
        const c = { x: i % state.width, y: Math.floor(i / state.width) };
        if (!occupied.has(key(c))) p = c;
      }
    }
    if (!p) return;
    occupied.add(key(p));
    state.food.push(p);
  }
}

/** Clasificación: vivos primero; luego quien murió más tarde. Empates comparten puesto. */
export function ranking(state: GameState): RankEntry[] {
  const sortKey = (s: Snake) => (s.alive ? Infinity : (s.diedAt ?? 0));
  const sorted = [...state.snakes].sort((a, b) => sortKey(b) - sortKey(a) || b.score - a.score);
  const entries: RankEntry[] = [];
  sorted.forEach((s, i) => {
    const prev = sorted[i - 1];
    const place = prev && sortKey(prev) === sortKey(s) ? entries[i - 1].place : i + 1;
    entries.push({ id: s.id, place, score: s.score, alive: s.alive });
  });
  return entries;
}

export function isDir(value: unknown): value is Dir {
  return typeof value === "string" && (DIRS as readonly string[]).includes(value);
}
