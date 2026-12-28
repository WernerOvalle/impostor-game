export type Level = "fácil" | "media" | "difícil";

export type RoundResult = {
  reto: string;
  nivel: Level;
  aciertos: number;
  posibles: number;
  saltado: boolean;
};

export function hitRate(r: RoundResult): number {
  return r.posibles > 0 ? r.aciertos / r.posibles : 0;
}

function step(level: Level, dir: 1 | -1): Level {
  const order: Level[] = ["fácil", "media", "difícil"];
  return order[Math.min(2, Math.max(0, order.indexOf(level) + dir))];
}

/**
 * Nivel del siguiente reto según cómo le fue al grupo.
 * Nadie adivinó o el reto se saltó: baja un nivel. Casi todos adivinaron: sube uno.
 */
export function suggestLevel(history: RoundResult[]): Level {
  const last = history[history.length - 1];
  if (!last) return "media";
  if (last.saltado || last.aciertos === 0) return step(last.nivel, -1);
  if (hitRate(last) >= 0.75) return step(last.nivel, 1);
  return last.nivel;
}

export function isLevel(value: unknown): value is Level {
  return value === "fácil" || value === "media" || value === "difícil";
}

export const LEVEL_HINT: Record<Level, string> = {
  fácil: "algo muy conocido, de una o dos palabras, como un animal o una acción simple",
  media: "una acción con un objeto o un animal, de dos a cuatro palabras",
  difícil: "una situación o profesión poco común, de tres a seis palabras",
};

export function fitsLevel(text: string, level: Level): boolean {
  const n = text.trim().split(/\s+/).filter(Boolean).length;
  if (level === "fácil") return n <= 2;
  if (level === "media") return n >= 2 && n <= 4;
  return n >= 3 && n <= 6;
}

const EASY = [
  "Un gato", "Un perro", "Un pez", "Dormir", "Nadar", "Bailar", "Llorar", "Un mono", "Un elefante", "Comer",
  "Un avión", "Un payaso", "Un bebé", "Cantar", "Un fantasma", "Un robot", "Un conejo", "Manejar", "Cocinar", "Un león",
];

const HARD = [
  "Un astronauta arreglando un cohete",
  "Un chef quemando la cena",
  "Un detective buscando pistas",
  "Un mago sacando un conejo",
  "Un bombero subiendo una escalera",
  "Un pirata buscando un tesoro",
  "Un doctor revisando a un paciente",
  "Un vaquero montando un caballo",
  "Una princesa perdiendo su zapato",
  "Un ninja escalando un muro",
  "Un fotógrafo persiguiendo un pájaro",
  "Un jardinero regando las plantas",
  "Un músico afinando su guitarra",
  "Un cartero entregando muchas cartas",
  "Un pescador atrapando algo enorme",
  "Un científico mezclando pociones",
  "Un árbitro sacando tarjeta roja",
  "Un mesero cargando muchos platos",
];

function pick(list: string[], used: Set<string>, isUsed: (used: Set<string>, text: string) => boolean, rand: () => number) {
  const free = list.filter((t) => !isUsed(used, t));
  const pool = free.length > 0 ? free : list;
  return pool[Math.floor(rand() * pool.length)];
}

/** Reto local del nivel pedido. El nivel medio usa el generador que ya existía. */
export function localPromptForLevel(
  level: Level,
  used: Set<string>,
  isUsed: (used: Set<string>, text: string) => boolean,
  medium: () => string,
  rand: () => number = Math.random
): string {
  if (level === "fácil") return pick(EASY, used, isUsed, rand);
  if (level === "difícil") return pick(HARD, used, isUsed, rand);
  return medium();
}
