import { formatTime, getPreset, timeLeft, type Session } from "@/lib/pomodoro/engine";
import { getExercise } from "@/lib/pomodoro/exercises";
import TimerRing from "./TimerRing";
import { Button, Label, display } from "./ui";

export function MissionList({ session }: { session: Session }) {
  return (
    <ol className="flex flex-wrap justify-center gap-2">
      {session.missions.map((m, i) => {
        const ex = getExercise(m.exerciseId);
        const tone =
          m.status === "done"
            ? "border-emerald-400/50 bg-emerald-400/10 text-emerald-200"
            : m.status === "skipped"
              ? "border-[#202040] bg-[#0a0a20] text-gray-600 line-through"
              : "border-[#2a2a5a] bg-[#0a0a20] text-gray-300";
        return (
          <li key={`${m.exerciseId}-${i}`} className={`rounded-full border px-3 py-1.5 text-xs font-bold ${tone}`}>
            <span aria-hidden>{m.status === "done" ? "✓" : ex.emoji}</span> {ex.title}
          </li>
        );
      })}
    </ol>
  );
}

export function FocusPanel({ session, now, paused, onPause }: { session: Session; now: number; paused: boolean; onPause: () => void }) {
  return (
    <div className="glass-panel flex flex-col items-center gap-6 rounded-3xl p-6 text-center">
      <div>
        <Label>Tiempo de enfoque</Label>
        <h2 className="mt-2 break-words text-2xl font-black text-white">{session.task || "Una sola tarea a la vez"}</h2>
      </div>
      <TimerRing left={timeLeft(session.clock, now)} total={session.clock.total} color="#fb7185" label="Enfoque" paused={paused} />
      <Button tone={paused ? "primary" : "ghost"} onClick={onPause} className="w-full max-w-xs">
        {paused ? "Continuar" : "Pausar"}
      </Button>
      <div className="flex flex-col gap-2">
        <Label>Misiones que te esperan en el descanso</Label>
        <MissionList session={session} />
      </div>
    </div>
  );
}

export function FocusDonePanel({ session, onBreak, onSkip }: { session: Session; onBreak: () => void; onSkip: () => void }) {
  const preset = getPreset(session.presetId);
  const seconds = session.longBreak ? preset.longBreak : preset.shortBreak;
  return (
    <div className="glass-panel flex flex-col items-center gap-5 rounded-3xl p-8 text-center animate-slide-up">
      <div className="text-6xl" aria-hidden>
        🍅
      </div>
      <h2 className="text-3xl font-black uppercase tracking-widest text-rose-300" style={display}>
        ¡Pomodoro listo!
      </h2>
      <p className="max-w-md text-gray-300">
        Te ganaste un descanso {session.longBreak ? "largo" : "corto"} de {seconds % 60 === 0 ? `${seconds / 60} min` : formatTime(seconds * 1000)}. Apártate de la pantalla y cumple{" "}
        {session.missions.length} misiones mirando a lo lejos.
      </p>
      <MissionList session={session} />
      <Button onClick={onBreak} className="w-full max-w-xs">
        Empezar descanso
      </Button>
      <button type="button" onClick={onSkip} className="text-xs font-bold uppercase tracking-widest text-gray-500 hover:text-white">
        Saltar descanso{session.combo > 0 ? " (pierdes el combo)" : ""}
      </button>
    </div>
  );
}
