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
};

/** Todas las misiones se hacen mirando a lo lejos. */
export const EXERCISES: Exercise[] = [
  {
    id: "horizonte",
    title: "Horizonte",
    emoji: "🌄",
    instructions: "Busca el punto más lejano que puedas ver, idealmente a más de 6 metros, y mira hacia allá con los ojos relajados.",
    voice: "Mira el punto más lejano que encuentres y relaja la vista.",
    seconds: 20,
    points: 25,
  },
  {
    id: "contorno",
    title: "Dibuja con la mirada",
    emoji: "✏️",
    instructions: "Elige un objeto lejano y recorre despacio todo su contorno con los ojos, como si lo dibujaras.",
    voice: "Recorre despacio con la mirada el contorno de un objeto lejano.",
    seconds: 30,
    points: 35,
  },
  {
    id: "parpadeo",
    title: "Parpadeo al horizonte",
    emoji: "😌",
    instructions: "Mira a lo lejos y, con cada señal, cierra los ojos por completo un momento y vuelve a abrirlos.",
    voice: "Mira a lo lejos y parpadea despacio con cada señal.",
    seconds: 20,
    points: 25,
    cueEvery: 4,
    cues: ["Parpadea"],
  },
  {
    id: "barrido",
    title: "Barrido del horizonte",
    emoji: "🌊",
    instructions: "Recorre despacio el paisaje lejano de un lado al otro. Con cada señal, cambia de sentido.",
    voice: "Recorre despacio el horizonte hacia la derecha.",
    seconds: 30,
    points: 30,
    cueEvery: 6,
    cues: ["Hacia la izquierda", "Hacia la derecha"],
  },
  {
    id: "infinito",
    title: "Infinito lejano",
    emoji: "♾️",
    instructions: "Mirando a lo lejos, dibuja despacio con los ojos un ocho acostado, como el símbolo del infinito.",
    voice: "Mirando a lo lejos, dibuja despacio un infinito con los ojos.",
    seconds: 30,
    points: 35,
    cueEvery: 15,
    cues: ["Cambia de sentido"],
  },
  {
    id: "movimiento",
    title: "Sigue el movimiento",
    emoji: "🐦",
    instructions: "Sigue con la mirada algo que se mueva a lo lejos: un ave, las hojas de un árbol, una nube o un auto.",
    voice: "Sigue con la mirada algo que se mueva a lo lejos.",
    seconds: 30,
    points: 30,
  },
  {
    id: "rumbos",
    title: "Cuatro rumbos",
    emoji: "🧭",
    instructions: "Con cada señal, lleva la mirada a un punto lejano en la dirección indicada, sin forzar los ojos.",
    voice: "Mira a lo lejos y sigue las direcciones.",
    seconds: 30,
    points: 30,
    cueEvery: 5,
    cues: ["Arriba", "Derecha", "Abajo", "Izquierda"],
  },
  {
    id: "ventana",
    title: "Expedición a la ventana",
    emoji: "🪟",
    instructions: "Acércate a una ventana y recorre con la mirada lo que hay afuera. Nunca mires directamente al sol.",
    voice: "Ve a una ventana y recorre con la mirada lo que hay afuera.",
    seconds: 40,
    points: 40,
  },
  {
    id: "afuera",
    title: "Salida al aire libre",
    emoji: "🌳",
    instructions: "Si puedes, sal a un patio, balcón o pasillo largo y mira hacia el fondo. Si no, usa el punto más lejano de la habitación.",
    voice: "Busca un espacio abierto y mira hacia el fondo.",
    seconds: 40,
    points: 40,
  },
];

export function getExercise(id: string): Exercise {
  return EXERCISES.find((e) => e.id === id) ?? EXERCISES[0];
}
