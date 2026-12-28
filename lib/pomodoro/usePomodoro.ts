"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useWakeLock } from "@/lib/useWakeLock";
import { buzz, playChime, speak, stopSpeaking, unlockAudio } from "./audio";
import { createSession, formatTime, getPreset, isPaused, tick, timeLeft, type GameEvent, type PresetId, type Session, type Step } from "./engine";
import { fillVariant, getExercise } from "./exercises";
import { ACHIEVEMENTS, EMPTY_PROGRESS, applyEvents, loadProgress, loadSession, rollDay, saveProgress, saveSession, type Progress } from "./progress";

export type Toast = { id: number; text: string };

export function usePomodoro() {
  const [ready, setReady] = useState(false);
  const [session, setSession] = useState<Session | null>(null);
  const [progress, setProgress] = useState<Progress>(EMPTY_PROGRESS);
  const [now, setNow] = useState(0);
  const [toast, setToast] = useState<Toast | null>(null);

  const sessionRef = useRef<Session | null>(null);
  const progressRef = useRef<Progress>(EMPTY_PROGRESS);
  const toastId = useRef(0);

  const updateProgress = useCallback((p: Progress) => {
    progressRef.current = p;
    setProgress(p);
    saveProgress(p);
  }, []);

  const notify = useCallback((text: string) => {
    toastId.current += 1;
    setToast({ id: toastId.current, text });
  }, []);

  const react = useCallback(
    (s: Session, events: GameEvent[]) => {
      if (events.length === 0) return;
      const before = progressRef.current;
      const { sound, voice } = before;
      const chime = (k: Parameters<typeof playChime>[0]) => sound && playChime(k);
      const say = (t: string) => voice && speak(t);

      let earned = 0;
      let label = "";
      for (const e of events) {
        switch (e.type) {
          case "reward":
            earned += e.reward.points;
            label ||= e.reward.label;
            break;
          case "focusDone":
            chime("focusDone");
            buzz([200, 100, 200, 100, 400]);
            say("Pomodoro completado. Es hora de descansar la vista.");
            break;
          case "missionStart":
            chime("start");
            say(fillVariant(getExercise(e.mission.exerciseId).voice, e.mission.variant));
            break;
          case "cue":
            chime("cue");
            buzz(80);
            say(e.text);
            break;
          case "missionEnd":
            chime("end");
            buzz([150, 80, 150]);
            say("Listo. Ya puedes volver.");
            break;
          case "breakDone":
            chime("breakDone");
            buzz(300);
            say("Terminó el descanso.");
            break;
        }
      }
      if (earned === 0) return;
      if (!events.some((e) => e.type === "focusDone" || e.type === "breakDone")) chime("reward");

      let text = `+${earned} pts · ${label}`;
      if (getPreset(s.presetId).ranked) {
        const after = applyEvents(before, events, s.combo, Date.now());
        updateProgress(after);
        const unlocked = ACHIEVEMENTS.find((a) => !a.unlocked(before) && a.unlocked(after));
        if (unlocked) text += ` · Logro: ${unlocked.emoji} ${unlocked.title}`;
      }
      notify(text);
    },
    [notify, updateProgress]
  );

  const commit = useCallback(
    (step: Step) => {
      if (step.session === sessionRef.current) return;
      sessionRef.current = step.session;
      setSession(step.session);
      saveSession(step.session);
      react(step.session, step.events);
    },
    [react]
  );

  useEffect(() => {
    const t = Date.now();
    const p = loadProgress(t);
    progressRef.current = p;
    setProgress(p);
    const saved = loadSession();
    setNow(t);
    if (saved) {
      sessionRef.current = saved;
      setSession(saved);
      commit(tick(saved, t));
    }
    setReady(true);
    return () => stopSpeaking();
  }, [commit]);

  const running = !!session && session.clock.endsAt !== null;

  useEffect(() => {
    if (!running) return;
    const run = () => {
      const s = sessionRef.current;
      if (!s) return;
      const t = Date.now();
      setNow(t);
      commit(tick(s, t));
    };
    const id = setInterval(run, 250);
    document.addEventListener("visibilitychange", run);
    return () => {
      clearInterval(id);
      document.removeEventListener("visibilitychange", run);
    };
  }, [running, commit]);

  useEffect(() => {
    if (!toast) return;
    const id = setTimeout(() => setToast(null), 3500);
    return () => clearTimeout(id);
  }, [toast]);

  const title = !session
    ? null
    : session.phase === "focus"
      ? `${formatTime(timeLeft(session.clock, now))} · Enfoque`
      : session.phase === "break"
        ? `${formatTime(timeLeft(session.clock, now))} · Descanso`
        : session.phase === "focusDone"
          ? "¡Pomodoro listo!"
          : "¡Descanso terminado!";

  const baseTitle = useRef<string | null>(null);
  useEffect(() => {
    if (title) {
      baseTitle.current ??= document.title;
      document.title = title;
    } else if (baseTitle.current) {
      document.title = baseTitle.current;
      baseTitle.current = null;
    }
  }, [title]);

  useWakeLock(running);

  const act = useCallback(
    (fn: (s: Session, now: number) => Step) => {
      unlockAudio();
      const s = sessionRef.current;
      if (!s) return;
      const t = Date.now();
      setNow(t);
      commit(tick(s, t));
      const current = sessionRef.current;
      if (current) commit(fn(current, t));
      return sessionRef.current;
    },
    [commit]
  );

  const start = (presetId: PresetId, task: string) => {
    unlockAudio();
    const t = Date.now();
    setNow(t);
    updateProgress(rollDay(progressRef.current, t));
    commit({ session: createSession(presetId, task, t), events: [] });
  };

  const clear = () => {
    stopSpeaking();
    sessionRef.current = null;
    setSession(null);
    saveSession(null);
    setToast(null);
  };

  const toggle = (key: "sound" | "voice") => {
    unlockAudio();
    const p = progressRef.current;
    if (key === "voice" && p.voice) stopSpeaking();
    updateProgress({ ...p, [key]: !p[key] });
  };

  return { ready, session, progress, now, toast, paused: !!session && isPaused(session), act, start, clear, toggle };
}
