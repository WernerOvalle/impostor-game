import type { ButtonHTMLAttributes, ReactNode } from "react";

export const display = { fontFamily: "var(--font-orbitron)" };

type BtnProps = ButtonHTMLAttributes<HTMLButtonElement> & { tone?: "primary" | "ghost" | "danger" };

const TONES = {
  primary: "bg-sky-400 text-[#04121f] hover:bg-sky-300",
  ghost: "border-2 border-[#2a2a5a] text-gray-200 hover:border-sky-400/60",
  danger: "bg-rose-500 text-white hover:bg-rose-400",
};

export function Button({ tone = "primary", className = "", ...rest }: BtnProps) {
  return (
    <button
      type="button"
      {...rest}
      className={`btn-press rounded-2xl px-5 py-3.5 text-sm font-black uppercase tracking-widest transition disabled:cursor-not-allowed disabled:opacity-40 ${TONES[tone]} ${className}`}
    />
  );
}

export function Label({ children }: { children: ReactNode }) {
  return <p className="text-xs font-bold uppercase tracking-widest text-gray-400">{children}</p>;
}

export function Bar({ ratio, color = "bg-sky-400" }: { ratio: number; color?: string }) {
  return (
    <div className="h-2 w-full overflow-hidden rounded-full bg-[#1a1a3a]">
      <div className={`h-full rounded-full transition-all ${color}`} style={{ width: `${Math.min(1, Math.max(0, ratio)) * 100}%` }} />
    </div>
  );
}
