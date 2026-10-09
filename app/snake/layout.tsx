import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Snake",
  description: "Snake multijugador: la pantalla muestra el juego y cada teléfono es un mando.",
};

export default function SnakeLayout({ children }: { children: React.ReactNode }) {
  return children;
}
