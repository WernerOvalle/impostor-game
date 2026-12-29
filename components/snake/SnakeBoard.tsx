"use client";

import { useEffect, useRef, useState, type RefObject } from "react";
import type { GameState } from "@/lib/snake/engine";
import { createArena, type ArenaHandle } from "@/lib/snake/arena3d";

type Props = {
  stateRef: RefObject<GameState | null>;
  /** Color hex de cada jugador (se lee en cada frame, sin re-render). */
  colorsRef: RefObject<Map<string, string>>;
  children?: React.ReactNode;
};

export default function SnakeBoard({ stateRef, colorsRef, children }: Props) {
  const wrapRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const arenaRef = useRef<ArenaHandle | null>(null);
  const [failed, setFailed] = useState(false);

  // La arena 3D ocupa todo el espacio disponible; la cámara encuadra el tablero entero.
  useEffect(() => {
    const wrap = wrapRef.current;
    const canvas = canvasRef.current;
    if (!wrap || !canvas) return;

    let arena: ArenaHandle;
    try {
      arena = createArena(canvas);
    } catch {
      setFailed(true);
      return;
    }
    arenaRef.current = arena;

    const resize = () => {
      const { width, height } = wrap.getBoundingClientRect();
      arena.resize(width, height);
    };
    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(wrap);
    return () => {
      ro.disconnect();
      arena.dispose();
      arenaRef.current = null;
    };
  }, []);

  // Bucle de dibujo: lee el estado de las refs en cada frame (sin estado de React).
  useEffect(() => {
    let raf = 0;
    const draw = (time: number) => {
      raf = requestAnimationFrame(draw);
      const arena = arenaRef.current;
      if (!arena) return;
      arena.render(stateRef.current, colorsRef.current ?? new Map(), time);
    };
    raf = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(raf);
  }, [stateRef, colorsRef]);

  return (
    <div ref={wrapRef} className="absolute inset-0">
      <div className="relative h-full w-full overflow-hidden rounded-xl border border-[#2a2a5a] shadow-[0_0_40px_rgba(60,60,180,0.25)]">
        <canvas ref={canvasRef} className="block h-full w-full" />
        {failed && (
          <p className="absolute inset-0 flex items-center justify-center px-6 text-center text-2xl font-bold text-red-300">
            Esta pantalla no puede mostrar la arena 3D.
          </p>
        )}
        {children}
      </div>
    </div>
  );
}
