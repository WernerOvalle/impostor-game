import { multiplier, type Session } from "@/lib/pomodoro/engine";
import { Button, Label, display } from "./ui";

export function SessionStats({ session }: { session: Session }) {
  const stats = [
    { label: "Puntos", value: session.score },
    { label: "Pomodoros", value: session.focuses },
    { label: "Misiones", value: session.missionsDone },
    { label: "Mejor combo", value: session.bestCombo },
  ];
  return (
    <div className="grid w-full grid-cols-2 gap-2 sm:grid-cols-4">
      {stats.map((s) => (
        <div key={s.label} className="rounded-2xl border border-[#202040] bg-[#0a0a20] p-3 text-center">
          <p className="text-2xl font-black text-sky-300" style={display}>
            {s.value}
          </p>
          <p className="text-[11px] font-bold uppercase tracking-wider text-gray-500">{s.label}</p>
        </div>
      ))}
    </div>
  );
}

export function BreakDonePanel({ session, onNext, onFinish }: { session: Session; onNext: () => void; onFinish: () => void }) {
  const perfect = session.missions.every((m) => m.status === "done");
  return (
    <div className="glass-panel flex flex-col items-center gap-5 rounded-3xl p-6 text-center animate-slide-up">
      <div className="text-5xl" aria-hidden>
        {perfect ? "🔥" : "🌤️"}
      </div>
      <h2 className="text-2xl font-black uppercase tracking-widest text-sky-300" style={display}>
        {perfect ? "¡Descanso perfecto!" : "Descanso terminado"}
      </h2>
      <p className="max-w-md text-gray-300">
        {perfect
          ? `Llevas ${session.combo} ${session.combo === 1 ? "descanso perfecto" : "descansos perfectos seguidos"}. Tu combo ahora multiplica los puntos por ×${multiplier(session.combo)}.`
          : "Cumple todas las misiones del próximo descanso para recuperar el combo."}
      </p>
      <SessionStats session={session} />
      <div className="grid w-full grid-cols-1 gap-3 sm:grid-cols-2">
        <Button tone="ghost" onClick={onFinish}>
          Terminar partida
        </Button>
        <Button onClick={onNext}>Siguiente pomodoro</Button>
      </div>
    </div>
  );
}

export function SummaryPanel({ session, ranked, onDone }: { session: Session; ranked: boolean; onDone: () => void }) {
  const minutes = Math.round(session.focusSeconds / 60);
  return (
    <section className="glass-panel flex flex-col items-center gap-5 rounded-3xl p-6 text-center animate-slide-up">
      <h2 className="text-3xl font-black uppercase tracking-widest text-sky-300" style={display}>
        Resultados
      </h2>
      <p className="text-gray-300">
        {session.focusSeconds >= 60 ? `${minutes} min de enfoque.` : session.focusSeconds > 0 ? `${session.focusSeconds} s de enfoque.` : "Esta vez no se completó ningún pomodoro."}{" "}
        {ranked ? "Tus puntos quedaron guardados como XP." : "La prueba no guarda XP."}
      </p>
      <SessionStats session={session} />
      {session.rewards.length > 0 && (
        <div className="flex w-full flex-col gap-2 text-left">
          <Label>Últimos puntos</Label>
          <ul className="flex flex-col gap-1">
            {session.rewards
              .slice(-8)
              .reverse()
              .map((r, i) => (
                <li key={i} className="flex justify-between rounded-xl bg-[#0a0a20] px-3 py-2 text-sm text-gray-300">
                  <span>{r.label}</span>
                  <span className="font-bold text-sky-300">+{r.points}</span>
                </li>
              ))}
          </ul>
        </div>
      )}
      <Button onClick={onDone} className="w-full">
        Volver al inicio
      </Button>
    </section>
  );
}
