import { EXERCISES } from "./exercises";
import { MAX_MISSION_LOG, type MissionLog } from "./missionTools";

const KEY = "pomodoro:missions";

export function loadMissionLog(): MissionLog[] {
  try {
    const raw = localStorage.getItem(KEY);
    const data = raw ? (JSON.parse(raw) as unknown) : [];
    if (!Array.isArray(data)) return [];
    return data
      .filter((m): m is MissionLog => !!m && typeof (m as MissionLog).id === "string" && typeof (m as MissionLog).done === "boolean")
      .filter((m) => EXERCISES.some((e) => e.id === m.id))
      .slice(-MAX_MISSION_LOG);
  } catch {
    return [];
  }
}

export function appendMissionLog(entries: MissionLog[]) {
  if (entries.length === 0) return;
  try {
    const next = [...loadMissionLog(), ...entries].slice(-MAX_MISSION_LOG);
    localStorage.setItem(KEY, JSON.stringify(next));
  } catch {
    // Sin almacenamiento: las preferencias duran solo esta partida.
  }
}
