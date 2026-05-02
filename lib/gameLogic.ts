export type Player = {
  name: string;
  isImpostor: boolean;
  word: string | null; // null si es impostor
};

export type GameState = {
  players: Player[];
  secretWord: string;
  category: string;
  impostorCount: number;
};

const WORD_CATEGORIES: Record<string, string[]> = {
  Animales: [
    "Perro", "Gato", "León", "Elefante", "Tigre", "Jirafa", "Pingüino",
    "Delfín", "Águila", "Cocodrilo", "Koala", "Panda", "Lobo", "Zorro",
    "Canguro", "Hipopótamo", "Rinoceronte", "Camello", "Gorila", "Tortuga",
  ],
  Comida: [
    "Pizza", "Hamburguesa", "Sushi", "Tacos", "Pasta", "Arroz", "Ensalada",
    "Helado", "Chocolate", "Naranja", "Manzana", "Pollo", "Sandía", "Uvas",
    "Fresa", "Mango", "Pera", "Aguacate", "Cebolla", "Zanahoria",
  ],
  Lugares: [
    "Playa", "Montaña", "Bosque", "Desierto", "Ciudad", "Castillo", "Cueva",
    "Isla", "Lago", "Volcán", "Cascada", "Mercado", "Estadio", "Hospital",
    "Aeropuerto", "Museo", "Biblioteca", "Parque", "Cementerio", "Faro",
  ],
  Objetos: [
    "Espada", "Escudo", "Llave", "Reloj", "Brújula", "Telescopio", "Mapa",
    "Linterna", "Cuerda", "Ancla", "Corona", "Anillo", "Collar", "Libro",
    "Guitarra", "Piano", "Computadora", "Teléfono", "Camara", "Bicicleta",
  ],
  Profesiones: [
    "Doctor", "Pirata", "Astronauta", "Detective", "Cocinero", "Bombero",
    "Mago", "Ninja", "Vikingo", "Arquitecto", "Científico", "Piloto",
    "Marinero", "Cazador", "Espia", "Boxeador", "Arqueólogo", "Mecánico",
    "Pintor", "Músico",
  ],
};

function shuffleArray<T>(array: T[]): T[] {
  const arr = [...array];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

export function assignRoles(
  playerNames: string[],
  impostorCount: number
): GameState {
  // Elegir categoria y palabra aleatoria
  const categories = Object.keys(WORD_CATEGORIES);
  const category = categories[Math.floor(Math.random() * categories.length)];
  const words = WORD_CATEGORIES[category];
  const secretWord = words[Math.floor(Math.random() * words.length)];

  // Mezclar jugadores y asignar impostores
  const shuffledNames = shuffleArray(playerNames);
  const impostorIndexes = new Set(
    shuffledNames.slice(0, impostorCount).map((_, i) => i)
  );

  const players: Player[] = shuffledNames.map((name, i) => ({
    name,
    isImpostor: impostorIndexes.has(i),
    word: impostorIndexes.has(i) ? null : secretWord,
  }));

  // Volver a mezclar para que no sea predecible quienes son impostores
  return {
    players: shuffleArray(players),
    secretWord,
    category,
    impostorCount,
  };
}

export function getCategories(): string[] {
  return Object.keys(WORD_CATEGORIES);
}
