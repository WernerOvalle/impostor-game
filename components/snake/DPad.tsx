"use client";

import type { Dir } from "@/lib/snake/engine";

type Props = {
  onDir: (dir: Dir) => void;
  disabled?: boolean;
  color: string;
};

const BUTTONS: { dir: Dir; label: string; area: string; aria: string }[] = [
  { dir: "up", label: "▲", area: "col-start-2 row-start-1", aria: "Arriba" },
  { dir: "left", label: "◀", area: "col-start-1 row-start-2", aria: "Izquierda" },
  { dir: "right", label: "▶", area: "col-start-3 row-start-2", aria: "Derecha" },
  { dir: "down", label: "▼", area: "col-start-2 row-start-3", aria: "Abajo" },
];

export default function DPad({ onDir, disabled = false, color }: Props) {
  return (
    <div
      className="grid grid-cols-3 grid-rows-3 gap-3 select-none"
      // Cuadrado que cabe en el contenedor (container query units): ancho y alto disponibles, máx. 22rem.
      style={{ touchAction: "none", width: "min(22rem, 100cqw, 100cqh)", height: "min(22rem, 100cqw, 100cqh)" }}
      onContextMenu={(e) => e.preventDefault()}
    >
      {BUTTONS.map((b) => (
        <button
          key={b.dir}
          type="button"
          aria-label={b.aria}
          disabled={disabled}
          // pointerdown responde al instante (sin esperar a soltar el dedo).
          onPointerDown={(e) => {
            e.preventDefault();
            if (!disabled) onDir(b.dir);
          }}
          className={`${b.area} flex items-center justify-center rounded-3xl border-2 text-5xl font-black transition active:scale-95 disabled:opacity-30`}
          style={{
            touchAction: "none",
            borderColor: color,
            color,
            background: "rgba(10, 10, 32, 0.85)",
            boxShadow: `0 0 18px ${color}40, inset 0 0 18px ${color}20`,
          }}
        >
          {b.label}
        </button>
      ))}
      <div
        className="col-start-2 row-start-2 rounded-full border-2 border-dashed opacity-40"
        style={{ borderColor: color }}
        aria-hidden
      />
    </div>
  );
}
