import { FALLBACK_PROMPTS } from "./fallbackPrompts";
import { promptKey } from "./promptText";
import { wasUsed } from "./usedPrompts";

// Generador local: corre en el teléfono y en cualquier navegador, sin clave ni servidor.
// Combina acciones y cosas para que los retos no se acaben ni se repitan.

const ACTIONS = [
  "Comer",
  "Cargar",
  "Buscar",
  "Perder",
  "Atrapar",
  "Soltar",
  "Esconder",
  "Lavar",
  "Romper",
  "Armar",
  "Abrir",
  "Cerrar",
  "Empujar",
  "Jalar",
  "Pintar",
  "Cortar",
  "Coser",
  "Inflar",
  "Patear",
  "Lanzar",
  "Atrapar al vuelo",
  "Dibujar",
  "Fotografiar",
  "Abrazar",
  "Saludar a",
  "Perseguir",
  "Esquivar",
  "Imitar a",
  "Bailar con",
  "Dormir junto a",
  "Asustarse por",
  "Reírse de",
  "Cuidar a",
  "Pasear a",
  "Bañar a",
  "Peinar a",
  "Vestir a",
  "Despertar a",
  "Enseñar a",
  "Regañar a",
];

const THINGS = [
  "un pingüino",
  "un gato",
  "un perro",
  "un elefante",
  "una serpiente",
  "un mono",
  "un canguro",
  "una gallina",
  "un pez",
  "un oso",
  "un loro",
  "una tortuga",
  "un conejo",
  "un caballo",
  "una vaca",
  "un león",
  "un ratón",
  "una mariposa",
  "un robot",
  "un fantasma",
  "un payaso",
  "un rey",
  "una princesa",
  "un pirata",
  "un astronauta",
  "un bebé",
  "un abuelo",
  "un chef",
  "un doctor",
  "un policía",
  "un bombero",
  "un mago",
  "un ninja",
  "un vaquero",
  "una pizza",
  "un helado",
  "un elote",
  "una sandía",
  "un pastel",
  "una sopa",
  "un café",
  "un paraguas",
  "una bicicleta",
  "un carro",
  "un avión",
  "un barco",
  "una pelota",
  "una guitarra",
  "un tambor",
  "un teléfono",
  "una cámara",
  "un libro",
  "una mochila",
  "un globo",
  "una cometa",
  "un regalo",
  "una llave",
  "un reloj",
  "unas gafas",
  "un sombrero",
  "una escalera",
  "una caja pesada",
  "un espejo",
  "una almohada",
  "un cepillo",
  "una escoba",
  "un martillo",
  "una linterna",
  "un mapa",
  "un tesoro",
];

function pick<T>(items: readonly T[], rand: () => number): T {
  return items[Math.floor(rand() * items.length)]!;
}

/** Devuelve un reto local que no esté en `used`. Si el catálogo se agota, inventa combinaciones. */
export function nextLocalPrompt(used: Set<string>, rand: () => number = Math.random): string {
  const unused = FALLBACK_PROMPTS.filter((prompt) => !wasUsed(used, prompt));
  if (unused.length > 0) return pick(unused, rand);

  for (let tries = 0; tries < 80; tries++) {
    const action = pick(ACTIONS, rand);
    const thing = pick(THINGS, rand);
    const text = `${action} ${thing}`;
    if (!wasUsed(used, text) && promptKey(text)) return text;
  }

  // Último recurso: variar con un número de intento para no trabar la partida.
  for (let n = 1; n < 1000; n++) {
    const text = `${pick(ACTIONS, rand)} ${pick(THINGS, rand)} otra vez`;
    if (!wasUsed(used, text)) return text;
  }
  return "Hacer una mímica libre";
}
