import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Pruebas de la IA",
  description: "Pruebas de las reglas que adaptan los retos con el modelo del navegador.",
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
