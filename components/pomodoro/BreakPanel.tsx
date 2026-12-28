"use client";

import { useState } from "react";
import {
  MAX_NOTE,
  POINTS,
  canStartMission,
  confirmMission,
  currentMission,
  endBreak,
  formatTime,
  getPreset,
  multiplier,
  skipMission,
  startMission,
  swapMission,
  timeLeft,
  togglePause,
  type Mission,
  type Session,
  type Step,
} from "@/lib/pomodoro/engine";
import { fillVariant, getExercise } from "@/lib/pomodoro/exercises";
import { MissionList } from "./FocusPanel";
import TimerRing from "./TimerRing";
import { Bar, Button, Label, display } from "./ui";

export type Act = (fn: (s: Session, now: number) => Step) => void;

function points(s: Session, base: number) {
  return Math.round(base * getPreset(s.presetId).pointScale * multiplier(s.combo));
}

export default function BreakPanel({ session, now, paused, act }: { session: Session; now: number; paused: boolean; act: Act }) {
  const mission = currentMission(session);
  const left = timeLeft(session.clock, now);
  const index = mission ? session.missions.indexOf(mission) + 1 : session.missions.length;
  const pending = session.missions.some((m) => m.status === "pending");

  return (
    <div className="glass-panel flex flex-col gap-5 rounded-3xl p-6">
      <div className="flex flex-col gap-2">
        <div className="flex items-center justify-between gap-3">
          <Label>{session.longBreak ? "Descanso largo" : "Descanso corto"}</Label>
          <div className="flex items-center gap-3">
            <span role="timer" className="text-xl font-black tabular-nums text-sky-300" style={display}>
              {formatTime(left)}
            </span>
            <button
              type="button"
              onClick={() => act(togglePause)}
              className="btn-press rounded-full border border-[#2a2a5a] px-3 py-1 text-xs font-bold uppercase tracking-widest text-gray-300"
            >
              {paused ? "Continuar" : "Pausar"}
            </button>
          </div>
        </div>
        <Bar ratio={left / session.clock.total} color={paused ? "bg-gray-600" : "bg-sky-400"} />
      </div>

      {mission ? (
        <MissionCard key={`${index}-${mission.exerciseId}`} session={session} mission={mission} index={index} now={now} paused={paused} act={act} />
      ) : (
        <div className="flex flex-col items-center gap-3 py-6 text-center">
          <div className="text-5xl" aria-hidden>
            {session.missions.every((m) => m.status === "done") ? "✨" : "☕"}
          </div>
          <h2 className="text-2xl font-black text-white">
            {session.missions.every((m) => m.status === "done") ? "¡Todas las misiones cumplidas!" : "Misiones terminadas"}
          </h2>
          <p className="max-w-sm text-gray-300">
            Disfruta el resto del descanso lejos de la pantalla. Estírate o toma agua.
            {session.missions.every((m) => m.status === "done") &&
              ` Al cerrar el descanso recibes +${points(session, session.longBreak ? POINTS.perfectLong : POINTS.perfectShort)} por descanso perfecto.`}
          </p>
        </div>
      )}

      <MissionList session={session} />

      {session.stage === "ready" && (
        <Button tone={pending ? "ghost" : "primary"} onClick={() => act(endBreak)}>
          {pending ? "Terminar descanso antes" : "Cerrar descanso"}
        </Button>
      )}
    </div>
  );
}

function MissionCard({
  session,
  mission,
  index,
  now,
  paused,
  act,
}: {
  session: Session;
  mission: Mission;
  index: number;
  now: number;
  paused: boolean;
  act: Act;
}) {
  const [note, setNote] = useState("");
  const ex = getExercise(mission.exerciseId);
  const stage = session.stage;
  const missionLeft = session.missionClock ? timeLeft(session.missionClock, now) : 0;
  const canStart = canStartMission(session, now);

  const header = (
    <div className="text-center">
      <Label>
        Misión {index} de {session.missions.length} · +{points(session, ex.points)}
      </Label>
      <h2 className="mt-2 text-2xl font-black text-white">
        <span aria-hidden>{ex.emoji}</span> {ex.title}
      </h2>
    </div>
  );

  if (stage === "countdown") {
    return (
      <div className="flex flex-col items-center gap-4 py-6 text-center">
        {header}
        <p className="text-7xl font-black text-sky-300" style={display} aria-live="polite">
          {Math.ceil(missionLeft / 1000)}
        </p>
        <p className="text-lg text-gray-200">Aparta la vista de la pantalla y busca algo lejano.</p>
      </div>
    );
  }

  if (stage === "active" && session.missionClock) {
    const cue = session.cuesFired > 0 && ex.cues ? ex.cues[(session.cuesFired - 1) % ex.cues.length] : null;
    return (
      <div className="flex flex-col items-center gap-4 text-center">
        {header}
        <TimerRing small left={missionLeft} total={session.missionClock.total} color="#34d399" label="Mira lejos" paused={paused} />
        <p className="text-lg font-bold text-emerald-200" aria-live="polite">
          {cue ?? "No mires aquí. Un sonido te avisará al terminar."}
        </p>
        <button type="button" onClick={() => act(skipMission)} className="text-xs font-bold uppercase tracking-widest text-gray-500 hover:text-white">
          Abandonar misión
        </button>
      </div>
    );
  }

  if (stage === "confirm") {
    return (
      <form
        className="flex flex-col gap-4"
        onSubmit={(e) => {
          e.preventDefault();
          act((s, t) => confirmMission(s, note, t));
        }}
      >
        {header}
        <p className="text-center text-gray-300">¿Cumpliste la misión?</p>
        {ex.question && (
          <label className="flex flex-col gap-2 text-sm text-gray-300">
            <span>
              {fillVariant(ex.question, mission.variant)} <span className="text-sky-300">(+{points(session, POINTS.observation)} extra)</span>
            </span>
            <input
              value={note}
              onChange={(e) => setNote(e.target.value)}
              maxLength={MAX_NOTE}
              placeholder="Opcional"
              className="rounded-2xl border border-[#2a2a5a] bg-[#050510] px-4 py-3 text-white outline-none focus:border-sky-400"
            />
          </label>
        )}
        <div className="grid grid-cols-2 gap-3">
          <Button tone="ghost" onClick={() => act(skipMission)}>
            No la hice
          </Button>
          <Button type="submit">Sí, la hice</Button>
        </div>
      </form>
    );
  }

  return (
    <div className="flex flex-col items-center gap-4 text-center">
      {header}
      <p className="max-w-md text-lg text-gray-200">{fillVariant(ex.instructions, mission.variant)}</p>
      <p className="text-sm text-gray-400">
        Dura {mission.seconds} segundos. {ex.cueEvery ? "Un sonido te marcará cada cambio." : "Un sonido te avisará cuando termines."}
      </p>
      <Button onClick={() => act(startMission)} disabled={!canStart} className="w-full max-w-xs">
        Empezar misión
      </Button>
      {!canStart && !paused && <p className="text-sm text-amber-200">Ya no queda tiempo suficiente en este descanso para esta misión.</p>}
      <div className="flex gap-6 text-gray-500">
        <button type="button" onClick={() => act((s) => swapMission(s))} className="text-xs font-bold uppercase tracking-widest hover:text-white">
          Cambiar misión
        </button>
        <button type="button" onClick={() => act(skipMission)} className="text-xs font-bold uppercase tracking-widest hover:text-white">
          Saltar
        </button>
      </div>
    </div>
  );
}
