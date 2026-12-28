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

/** Todas las misiones comparten la misma base: mirar a lo lejos con la vista relajada. */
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
    id: "ventana",
    title: "Expedición a la ventana",
    emoji: "🪟",
    instructions: "Acércate a una ventana y mira lo más lejos que puedas hacia afuera. Nunca mires directamente al sol.",
    voice: "Ve a una ventana y mira lo más lejos que puedas.",
    seconds: 40,
    points: 40,
    question: "¿Qué fue lo más lejano que viste?",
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
    id: "respira",
    title: "Respirar con la distancia",
    emoji: "🌬️",
    instructions: "Mantén la mirada en un punto lejano y respira despacio. Suelta los hombros y relaja el entrecejo.",
    voice: "Mira a lo lejos y respira despacio.",
    seconds: 30,
    points: 30,
    cueEvery: 5,
    cues: ["Suelta el aire", "Toma aire"],
  },
  {
    id: "detalles",
    title: "Detalles lejanos",
    emoji: "🔎",
    instructions: "Mira a lo lejos con calma y fíjate en algún detalle pequeño del paisaje. Sin forzar la vista.",
    voice: "Mira a lo lejos con calma y fíjate en algún detalle.",
    seconds: 30,
    points: 30,
    question: "¿Qué detalle lejano notaste?",
  },
  {
    id: "panorama",
    title: "Panorama",
    emoji: "🌊",
    instructions: "Abre la mirada y observa todo el paisaje lejano a la vez, sin concentrarte en un solo punto.",
    voice: "Observa todo el paisaje lejano con la mirada abierta.",
    seconds: 30,
    points: 30,
  },
  {
    id: "afuera",
    title: "Salida al aire libre",
    emoji: "🌳",
    instructions: "Si puedes, sal a un patio, balcón o pasillo largo y mira hacia el fondo. Si no, usa el punto más lejano de la habitación.",
    voice: "Busca un espacio abierto y mira hacia el fondo.",
    seconds: 40,
    points: 40,
    question: "¿Desde dónde miraste a lo lejos?",
  },
  {
    id: "color",
    title: "Color en la distancia",
    emoji: "🎨",
    instructions: "Mira a lo lejos y nota si aparece algo de color {variant} en el paisaje.",
    voice: "Mira a lo lejos y nota si ves algo de color {variant}.",
    seconds: 30,
    points: 30,
    question: "¿Qué viste de color {variant} a lo lejos?",
    variants: ["rojo", "azul", "verde", "amarillo", "blanco", "naranja"],
  },
];

export function getExercise(id: string): Exercise {
  return EXERCISES.find((e) => e.id === id) ?? EXERCISES[0];
}

export function fillVariant(text: string, variant?: string): string {
  return text.replace(/\{variant\}/g, variant ?? "");
}
