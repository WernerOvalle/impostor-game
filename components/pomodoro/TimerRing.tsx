import { formatTime } from "@/lib/pomodoro/engine";
import { display } from "./ui";

type Props = { left: number; total: number; color: string; label: string; paused?: boolean; small?: boolean };

export default function TimerRing({ left, total, color, label, paused = false, small = false }: Props) {
  const r = 90;
  const c = 2 * Math.PI * r;
  const ratio = total > 0 ? left / total : 0;
  return (
    <div className={`relative mx-auto ${small ? "h-40 w-40" : "h-64 w-64 sm:h-72 sm:w-72"}`}>
      <svg viewBox="0 0 200 200" className="h-full w-full -rotate-90" aria-hidden>
        <circle cx="100" cy="100" r={r} fill="none" stroke="#1a1a3a" strokeWidth="10" />
        <circle
          cx="100"
          cy="100"
          r={r}
          fill="none"
          stroke={paused ? "#4b5563" : color}
          strokeWidth="10"
          strokeLinecap="round"
          strokeDasharray={c}
          strokeDashoffset={c * (1 - ratio)}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center gap-1">
        <span className="text-xs font-bold uppercase tracking-widest text-gray-400">{paused ? "En pausa" : label}</span>
        <span
          role="timer"
          className={`font-black tabular-nums ${small ? "text-3xl" : "text-5xl sm:text-6xl"} ${paused ? "text-gray-500" : "text-white"}`}
          style={display}
        >
          {formatTime(left)}
        </span>
      </div>
    </div>
  );
}
