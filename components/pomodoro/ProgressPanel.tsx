import { ACHIEVEMENTS, DAILY_GOAL, levelFor, type Progress } from "@/lib/pomodoro/progress";
import { Bar, Label, display } from "./ui";

export default function ProgressPanel({ progress }: { progress: Progress }) {
  const level = levelFor(progress.xp);
  const stats = [
    { label: "Pomodoros", value: progress.focuses },
    { label: "Misiones", value: progress.missions },
    { label: "Días seguidos", value: progress.dayStreak },
  ];
  return (
    <section className="card flex flex-col gap-5 rounded-3xl p-5">
      <div className="flex flex-col gap-2">
        <div className="flex items-center justify-between gap-3">
          <p className="font-black text-sky-300">
            <span aria-hidden>{level.emoji}</span> Nivel {level.number} · {level.name}
          </p>
          <p className="text-sm font-bold tabular-nums text-gray-300">{progress.xp} XP</p>
        </div>
        <Bar ratio={level.ratio} />
        <p className="text-xs text-gray-500">
          {level.next ? `Faltan ${level.next.xp - progress.xp} XP para ${level.next.name}.` : "Alcanzaste el nivel máximo."}
        </p>
      </div>

      <div className="flex flex-col gap-2">
        <div className="flex items-center justify-between">
          <Label>Meta de hoy</Label>
          <span className="text-sm font-bold text-gray-300">
            {Math.min(progress.dayFocuses, DAILY_GOAL)}/{DAILY_GOAL} pomodoros
          </span>
        </div>
        <Bar ratio={progress.dayFocuses / DAILY_GOAL} color="bg-rose-400" />
        <p className="text-xs text-gray-500">
          {progress.dayFocuses >= DAILY_GOAL ? "¡Meta cumplida! " : ""}Hoy llevas {progress.dayMissions}{" "}
          {progress.dayMissions === 1 ? "misión" : "misiones"} de visión.
        </p>
      </div>

      <div className="grid grid-cols-3 gap-2">
        {stats.map((s) => (
          <div key={s.label} className="rounded-2xl border border-[#202040] bg-[#0a0a20] p-3 text-center">
            <p className="text-2xl font-black text-white" style={display}>
              {s.value}
            </p>
            <p className="text-[11px] font-bold uppercase tracking-wider text-gray-500">{s.label}</p>
          </div>
        ))}
      </div>

      <div className="flex flex-col gap-2">
        <Label>Logros</Label>
        <ul className="grid grid-cols-2 gap-2 sm:grid-cols-4">
          {ACHIEVEMENTS.map((a) => {
            const on = a.unlocked(progress);
            return (
              <li
                key={a.id}
                className={`rounded-2xl border p-3 text-center ${on ? "border-sky-400/50 bg-sky-400/10" : "border-[#202040] bg-[#0a0a20] opacity-50"}`}
              >
                <span className={`text-2xl ${on ? "" : "grayscale"}`} aria-hidden>
                  {a.emoji}
                </span>
                <p className="mt-1 text-xs font-bold text-white">{a.title}</p>
                <p className="text-[11px] text-gray-400">{on ? "Desbloqueado" : a.goal}</p>
              </li>
            );
          })}
        </ul>
      </div>
    </section>
  );
}
