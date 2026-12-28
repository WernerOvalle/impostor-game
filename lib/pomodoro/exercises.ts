export type Exercise = {
  id: string;
  title: string;
  emoji: string;
  /** Instrucción que se lee antes de apartar la vista. */
  instructions: string;
  /** Frase corta que se dice en voz alta al empezar. */
  voice: string;
  seconds: number;
  points: number;
  /** Cada cuántos segundos suena una señal para guiar sin mirar la pantalla. */
  cueEvery?: number;
  /** Indicaciones que se alternan con cada señal. */
  cues?: string[];
  /** Pregunta al volver. Responderla da puntos extra. */
  question?: string;
  variants?: string[];
};

export const EXERCISES: Exercise[] = [
  {
    id: "horizonte",
    title: "Horizonte",
    emoji: "🌄",
    instructions: "Busca el punto más lejano que puedas ver, idealmente a más de 6 metros, y mantén la mirada ahí con los ojos relajados.",
    voice: "Mira el punto más lejano que encuentres y relaja la vista.",
    seconds: 20,
    points: 25,
  },
  {
    id: "detalles",
    title: "Cazador de detalles",
    emoji: "🔎",
    instructions: "Mira a lo lejos y encuentra tres detalles pequeños que normalmente pasarías por alto. Memorízalos.",
    voice: "Busca tres detalles pequeños a lo lejos y memorízalos.",
    seconds: 30,
    points: 30,
    question: "¿Qué detalle lejano encontraste?",
  },
  {
    id: "enfoque",
    title: "Cerca y lejos",
    emoji: "🔭",
    instructions: "Levanta un dedo frente a ti. Con cada señal, alterna la mirada entre el dedo y un objeto lejano.",
    voice: "Mira a lo lejos. Con cada señal, cambia entre tu dedo y lo lejano.",
    seconds: 30,
    points: 35,
    cueEvery: 5,
    cues: ["Cerca", "Lejos"],
  },
  {
    id: "barrido",
    title: "Barrido del horizonte",
    emoji: "🌊",
    instructions: "Recorre despacio el paisaje lejano de izquierda a derecha. Con cada señal, cambia de sentido.",
    voice: "Recorre despacio el horizonte de izquierda a derecha.",
    seconds: 30,
    points: 30,
    cueEvery: 10,
    cues: ["Hacia la izquierda", "Hacia la derecha"],
  },
  {
    id: "color",
    title: "Color escondido",
    emoji: "🎨",
    instructions: "Encuentra a lo lejos todos los objetos de color {variant} que puedas.",
    voice: "Busca a lo lejos objetos de color {variant}.",
    seconds: 30,
    points: 30,
    question: "¿Qué objeto de color {variant} viste?",
    variants: ["rojo", "azul", "verde", "amarillo", "blanco", "naranja"],
  },
  {
    id: "movimiento",
    title: "Sigue el movimiento",
    emoji: "🐦",
    instructions: "Sigue con la mirada algo que se mueva a lo lejos: un ave, las hojas de un árbol, una nube o un auto.",
    voice: "Sigue con la mirada algo que se mueva a lo lejos.",
    seconds: 30,
    points: 30,
    question: "¿Qué viste moverse?",
  },
  {
    id: "planos",
    title: "Tres distancias",
    emoji: "🏔️",
    instructions: "Elige tres objetos: uno a media distancia, uno lejos y uno lo más lejos posible. Con cada señal, pasa al siguiente.",
    voice: "Elige tres objetos a distintas distancias y empieza por el más cercano.",
    seconds: 30,
    points: 35,
    cueEvery: 6,
    cues: ["Lejos", "Muy lejos", "Media distancia"],
  },
  {
    id: "parpadeo",
    title: "Parpadeo al horizonte",
    emoji: "😌",
    instructions: "Mira a lo lejos y, con cada señal, parpadea lento y completo varias veces.",
    voice: "Mira a lo lejos y parpadea despacio con cada señal.",
    seconds: 20,
    points: 25,
    cueEvery: 5,
    cues: ["Parpadea"],
  },
  {
    id: "contorno",
    title: "Dibuja con la mirada",
    emoji: "✏️",
    instructions: "Elige un objeto lejano y recorre todo su contorno con los ojos, como si lo dibujaras.",
    voice: "Recorre con la mirada el contorno de un objeto lejano.",
    seconds: 25,
    points: 30,
    question: "¿Qué objeto dibujaste con la mirada?",
  },
  {
    id: "ventana",
    title: "Expedición a la ventana",
    emoji: "🪟",
    instructions: "Acércate a una ventana y observa lo que hay afuera. Nunca mires directamente al sol.",
    voice: "Ve a una ventana y observa lo que hay afuera.",
    seconds: 40,
    points: 40,
    question: "¿Qué viste afuera?",
  },
];

export function getExercise(id: string): Exercise {
  return EXERCISES.find((e) => e.id === id) ?? EXERCISES[0];
}

export function fillVariant(text: string, variant?: string): string {
  return text.replace(/\{variant\}/g, variant ?? "");
}
