// Catálogo de juegos del menú. Para agregar uno nuevo basta con sumar una entrada.
export type GameEntry = {
  id: string;
  title: string;
  description: string;
  emoji: string;
  /** Clases Tailwind del acento de la tarjeta. */
  accent: { text: string; border: string; glow: string };
  players: string;
  /** Ruta donde empieza el juego (en la pantalla principal). */
  href: string;
  /** Si el juego usa teléfonos como mando: ruta del mando (recibe ?room=CODIGO). */
  joinPath?: string;
};

export const GAMES: GameEntry[] = [
  {
    id: "impostor",
    title: "Impostor",
    description: "Descubran quién no sabe la palabra secreta. Pasando un teléfono o cada quien con el suyo.",
    emoji: "☠️",
    accent: {
      text: "text-red-400",
      border: "hover:border-red-500/60",
      glow: "hover:shadow-[0_0_40px_rgba(239,68,68,0.25)]",
    },
    players: "3 a 12 jugadores · un teléfono o cada quien el suyo",
    href: "/impostor",
    joinPath: "/impostor/join",
  },
  {
    id: "snake",
    title: "Snake",
    description: "Todos contra todos en la pantalla grande; cada teléfono es un mando. Las paredes se atraviesan: sales por el otro lado.",
    emoji: "🐍",
    accent: {
      text: "text-green-400",
      border: "hover:border-green-500/60",
      glow: "hover:shadow-[0_0_40px_rgba(34,197,94,0.25)]",
    },
    players: "2 a 8 jugadores · TV/PC + teléfonos",
    href: "/snake/host",
    joinPath: "/snake/controller",
  },
  {
    id: "mimica",
    title: "Mímicas",
    description: "Retos nuevos para actuar. Se anotan los jugadores, quién atinó y el puntaje.",
    emoji: "🎭",
    accent: {
      text: "text-amber-300",
      border: "hover:border-amber-400/60",
      glow: "hover:shadow-[0_0_40px_rgba(251,191,36,0.25)]",
    },
    players: "2 a 12 jugadores · una pantalla",
    href: "/mimica",
  },
  {
    id: "pomodoro",
    title: "Pomodoro",
    description: "Enfócate y suma puntos. En cada descanso, cumple misiones mirando a lo lejos para descansar la vista.",
    emoji: "🍅",
    accent: {
      text: "text-sky-300",
      border: "hover:border-sky-400/60",
      glow: "hover:shadow-[0_0_40px_rgba(56,189,248,0.25)]",
    },
    players: "1 jugador · una pantalla",
    href: "/pomodoro",
  },
];
