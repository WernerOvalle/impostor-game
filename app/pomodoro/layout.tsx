import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Pomodoro",
  description: "Juego de Pomodoro con misiones de visión lejana durante los descansos.",
};

export default function PomodoroLayout({ children }: { children: React.ReactNode }) {
  return children;
}
