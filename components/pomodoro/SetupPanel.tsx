"use client";

import { useState } from "react";
import { MAX_TASK, POINTS, PRESETS, SET_SIZE, type PresetId } from "@/lib/pomodoro/engine";
import { Button, Label, display } from "./ui";

function span(seconds: number) {
  return seconds >= 60 ? `${Math.round(seconds / 60)} min` : `${seconds} s`;
}

export default function SetupPanel({ onStart }: { onStart: (preset: PresetId, task: string) => void }) {
  const [presetId, setPresetId] = useState<PresetId>("classic");
  const [task, setTask] = useState("");

  return (
    <form
      className="glass-panel flex flex-col gap-6 rounded-3xl p-6 animate-slide-up"
      onSubmit={(e) => {
        e.preventDefault();
        onStart(presetId, task);
      }}
    >
      <div className="text-center">
        <div className="mb-3 text-6xl" aria-hidden>
          🍅
        </div>
        <h1 className="text-3xl font-black uppercase tracking-widest text-sky-300 sm:text-4xl" style={display}>
          Pomodoro
        </h1>
        <p className="mx-auto mt-3 max-w-md text-sm text-gray-400">
          Concéntrate para cosechar pomodoros. En cada descanso, mira a lo lejos para descansar la vista. Las misiones le dan variedad a esa pausa y te suman puntos.
        </p>
      </div>

      <div className="flex flex-col gap-2">
        <Label>Ritmo</Label>
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
          {PRESETS.map((p) => (
            <button
              key={p.id}
              type="button"
              aria-pressed={p.id === presetId}
              onClick={() => setPresetId(p.id)}
              className={`btn-press rounded-2xl border p-4 text-left transition ${
                p.id === presetId ? "border-sky-400 bg-sky-400/15" : "border-[#202040] bg-[#0a0a20]"
              }`}
            >
              <p className="font-black text-white">{p.label}</p>
              <p className="mt-1 text-xs text-gray-400">
                {span(p.focus)} de enfoque · {span(p.shortBreak)} de descanso
              </p>
              <p className="text-xs text-gray-500">
                {p.ranked
                  ? `Descanso largo de ${span(p.longBreak)}${p.pointScale < 1 ? ` · ${Math.round(p.pointScale * 100)}% de puntos` : ""}`
                  : "Para conocer el juego. No guarda XP."}
              </p>
            </button>
          ))}
        </div>
      </div>

      <label className="flex flex-col gap-2">
        <Label>¿En qué te vas a enfocar? (opcional)</Label>
        <input
          value={task}
          onChange={(e) => setTask(e.target.value)}
          maxLength={MAX_TASK}
          placeholder="Ej.: estudiar el capítulo 3"
          className="rounded-2xl border border-[#2a2a5a] bg-[#050510] px-4 py-3 text-white outline-none focus:border-sky-400"
        />
      </label>

      <ul className="grid gap-2 text-sm text-gray-300 sm:grid-cols-2">
        <li>🍅 Completa un pomodoro: +{POINTS.focus}</li>
        <li>👀 Cumple una misión de visión: +25 a +40</li>
        <li>📝 Anota lo que viste: +{POINTS.observation}</li>
        <li>✨ Descanso perfecto: +{POINTS.perfectShort} y sube tu combo</li>
        <li className="sm:col-span-2">
          🧺 Cada {SET_SIZE} pomodoros: +{POINTS.fullSet} y un descanso largo. Saltar una misión reinicia el combo.
        </li>
      </ul>

      <Button type="submit" className="py-4 text-lg">
        Empezar
      </Button>

      <p className="text-center text-xs text-gray-500">
        Es un juego de hábitos y no reemplaza una consulta médica. Nunca mires directamente al sol.
      </p>
    </form>
  );
}
