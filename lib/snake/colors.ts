export type SnakeColor = { hex: string; name: string };

// 8 colores bien distinguibles sobre fondo oscuro (uno por jugador).
export const SNAKE_COLORS: readonly SnakeColor[] = [
  { hex: "#ef4444", name: "Rojo" },
  { hex: "#3b82f6", name: "Azul" },
  { hex: "#22c55e", name: "Verde" },
  { hex: "#eab308", name: "Amarillo" },
  { hex: "#a855f7", name: "Morado" },
  { hex: "#ec4899", name: "Rosa" },
  { hex: "#f97316", name: "Naranja" },
  { hex: "#06b6d4", name: "Cian" },
];
