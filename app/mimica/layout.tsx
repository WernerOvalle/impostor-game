import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Mímicas",
  description: "Mímicas en grupo: retos nuevos, jugadores con nombre y puntaje de quién atinó.",
};

export default function MimicaLayout({ children }: { children: React.ReactNode }) {
  return children;
}
