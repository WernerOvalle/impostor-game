import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Snake",
  description: "Snake multijugador en una arena 3D: la pantalla muestra el juego y cada teléfono es un mando. Al cruzar un borde, la serpiente sale por el lado opuesto.",
};

export default function SnakeLayout({ children }: { children: React.ReactNode }) {
  return children;
}
