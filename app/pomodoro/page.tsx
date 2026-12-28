"use client";

import { useEffect, useRef, useState } from "react";
import BackToMenu from "@/components/BackToMenu";
import BreakPanel from "@/components/pomodoro/BreakPanel";
import { FocusDonePanel, FocusPanel } from "@/components/pomodoro/FocusPanel";
import ProgressPanel from "@/components/pomodoro/ProgressPanel";
import SetupPanel from "@/components/pomodoro/SetupPanel";
import { BreakDonePanel, SummaryPanel } from "@/components/pomodoro/SummaryPanel";
import { Button } from "@/components/pomodoro/ui";
import { SET_SIZE, cycleIndex, endBreak, getPreset, multiplier, nextFocus, startBreak, togglePause, type Session } from "@/lib/pomodoro/engine";
import { usePomodoro } from "@/lib/pomodoro/usePomodoro";
import { checkModel, createModelSession } from "@/lib/llm/chrome";
import { chooseMission, POMODORO_SYSTEM } from "@/lib/pomodoro/chooseMission";
import { setPendingExercise } from "@/lib/pomodoro/engine";
import { appendMissionLog, loadMissionLog } from "@/lib/pomodoro/missionLog";

export default function PomodoroPage() {
  const game = usePomodoro();
  const { session, progress, now, paused, act } = game;
  const [summary, setSummary] = useState<Session | null>(null);
  const [quitting, setQuitting] = useState(false);
  const [adaptNote, setAdaptNote] = useState("");
  const modelRef = useRef<LanguageModelSession | null>(null);
  const adaptedBreak = useRef("");

  useEffect(() => {
    void checkModel(POMODORO_SYSTEM).then(async (status) => {
      if (status === "unavailable") return;
      modelRef.current = await createModelSession(POMODORO_SYSTEM);
    });
    return () => {
      modelRef.current?.destroy();
      modelRef.current = null;
    };
  }, []);

  // La primera misión sigue siendo mirar lejos. Las demás se adaptan a lo que la persona suele cumplir.
  useEffect(() => {
    if (!session || (session.phase !== "focus" && session.phase !== "focusDone")) return;
    const key = `${session.focuses}:${session.longBreak}`;
    if (adaptedBreak.current === key) return;
    adaptedBreak.current = key;
    const log = loadMissionLog();
    const snapshot = session.missions;
    void (async () => {
      const used = snapshot.map((m) => m.exerciseId);
      let note = "";
      for (let i = 1; i < snapshot.length; i++) {
        const others = used.filter((_, j) => j !== i);
        const choice = await chooseMission(modelRef.current, log, others);
        used[i] = choice.id;
        if (choice.id !== snapshot[i].exerciseId) act((s) => setPendingExercise(s, i, choice.id));
        if (choice.source === "chrome") note = "La IA eligió estas misiones según las que sueles cumplir.";
        else if (log.length > 0) note = "Estas misiones se ajustaron a las que sueles cumplir.";
      }
      setAdaptNote(note);
    })();
  }, [session, act]);

  const rememberMissions = (s: Session) => {
    appendMissionLog(s.missions.filter((m) => m.status !== "pending").map((m) => ({ id: m.exerciseId, done: m.status === "done" })));
  };

  const finish = () => {
    if (!session) return;
    const final = act((s) => {
      if (s.phase !== "break") return { session: s, events: [] };
      const step = endBreak(s);
      return { session: step.session, events: step.events.filter((e) => e.type === "reward") };
    });
    rememberMissions(final ?? session);
    setSummary(final ?? session);
    setQuitting(false);
    game.clear();
  };

  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-3xl flex-col gap-5 px-4 py-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <BackToMenu />
        <div className="flex gap-2">
          {(["sound", "voice"] as const).map((key) => (
            <button
              key={key}
              type="button"
              aria-pressed={progress[key]}
              onClick={() => game.toggle(key)}
              className={`btn-press rounded-full border px-3 py-2 text-xs font-bold uppercase tracking-widest ${
                progress[key] ? "border-sky-400/50 bg-sky-400/10 text-sky-200" : "border-[#2a2a5a] text-gray-500"
              }`}
            >
              {key === "sound" ? "Sonido" : "Voz"} {progress[key] ? "sí" : "no"}
            </button>
          ))}
        </div>
      </div>

      {!game.ready ? null : summary ? (
        <>
          <SummaryPanel session={summary} ranked={getPreset(summary.presetId).ranked} onDone={() => setSummary(null)} />
          <ProgressPanel progress={progress} />
        </>
      ) : !session ? (
        <>
          <SetupPanel onStart={game.start} />
          <ProgressPanel progress={progress} />
        </>
      ) : (
        <section className="flex flex-col gap-4">
          <Hud session={session} toast={game.toast?.text ?? null} />

          {session.phase === "focus" && <FocusPanel session={session} now={now} paused={paused} onPause={() => act(togglePause)} />}
          {session.phase === "focusDone" && <FocusDonePanel session={session} onBreak={() => act(startBreak)} onSkip={() => act(endBreak)} />}
          {session.phase === "break" && (
            <>
              {adaptNote && <p className="text-center text-sm text-sky-200">{adaptNote}</p>}
              <BreakPanel session={session} now={now} paused={paused} act={act} />
            </>
          )}
          {session.phase === "breakDone" && (
            <BreakDonePanel
              session={session}
              onNext={() => {
                rememberMissions(session);
                act((s, t) => nextFocus(s, t));
              }}
              onFinish={finish}
            />
          )}

          {session.phase !== "breakDone" &&
            (quitting ? (
              <div className="card flex flex-col gap-3 rounded-3xl p-4 text-center">
                <p className="text-sm text-gray-300">
                  {session.phase === "focus" ? "El pomodoro en curso no sumará puntos." : "Se cerrará la partida con los puntos que llevas."}
                </p>
                <div className="grid grid-cols-2 gap-3">
                  <Button tone="ghost" onClick={() => setQuitting(false)}>
                    Seguir
                  </Button>
                  <Button tone="danger" onClick={finish}>
                    Terminar
                  </Button>
                </div>
              </div>
            ) : (
              <button type="button" onClick={() => setQuitting(true)} className="py-2 text-sm font-bold uppercase tracking-widest text-gray-500 hover:text-white">
                Terminar partida
              </button>
            ))}
        </section>
      )}
    </main>
  );
}

function Hud({ session, toast }: { session: Session; toast: string | null }) {
  const index = cycleIndex(session);
  const done = session.phase === "focus" ? index - 1 : index;
  const preset = getPreset(session.presetId);
  return (
    <div className="card flex flex-wrap items-center justify-between gap-3 rounded-3xl px-5 py-3">
      <div>
        <p className="text-xs font-bold uppercase tracking-widest text-gray-400">
          Pomodoro {index} de {SET_SIZE}
          {!preset.ranked && " · Prueba"}
        </p>
        <p className="mt-1 text-xl" aria-label={`${done} de ${SET_SIZE} completados`}>
          {Array.from({ length: SET_SIZE }, (_, i) => (
            <span key={i} className={i < done ? "" : "opacity-30 grayscale"} aria-hidden>
              🍅
            </span>
          ))}
        </p>
      </div>
      <div className="flex gap-5 text-right">
        <div>
          <p className="text-xs font-bold uppercase tracking-widest text-gray-400">Combo</p>
          <p className={`text-lg font-black ${session.combo > 0 ? "text-amber-300" : "text-gray-500"}`}>×{multiplier(session.combo)}</p>
        </div>
        <div>
          <p className="text-xs font-bold uppercase tracking-widest text-gray-400">Puntos</p>
          <p className="text-lg font-black tabular-nums text-sky-300">{session.score}</p>
        </div>
      </div>
      <p role="status" className={`min-h-5 w-full text-sm ${toast ? "font-bold text-emerald-300" : "text-gray-500"}`}>
        {toast ?? (preset.ranked ? "Cada punto suma XP a tu nivel." : "Modo de prueba: los puntos no se guardan.")}
      </p>
    </div>
  );
}
