import type { Metadata } from "next";
import BackToMenu from "@/components/BackToMenu";

export const metadata: Metadata = {
  title: "Impostor",
  description: "El juego del impostor — ¿quién no sabe la palabra?",
};

export default function ImpostorLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <BackToMenu floating />
      {children}
    </>
  );
}
