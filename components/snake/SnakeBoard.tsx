"use client";

import { useEffect, useRef, type RefObject } from "react";
import { GRID_HEIGHT, GRID_WIDTH, type Dir, type GameState } from "@/lib/snake/engine";

type Props = {
  stateRef: RefObject<GameState | null>;
  /** Color hex de cada jugador (se lee en cada frame, sin re-render). */
  colorsRef: RefObject<Map<string, string>>;
  children?: React.ReactNode;
};

const EYE_OFFSET: Record<Dir, [number, number, number, number]> = {
  up: [0.3, 0.3, 0.7, 0.3],
  down: [0.3, 0.7, 0.7, 0.7],
  left: [0.3, 0.3, 0.3, 0.7],
  right: [0.7, 0.3, 0.7, 0.7],
};

export default function SnakeBoard({ stateRef, colorsRef, children }: Props) {
  const wrapRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const sizeRef = useRef({ cell: 0, dpr: 1 });

  // Ajusta el canvas al espacio disponible manteniendo celdas cuadradas.
  useEffect(() => {
    const wrap = wrapRef.current;
    const canvas = canvasRef.current;
    if (!wrap || !canvas) return;
    const resize = () => {
      const { width, height } = wrap.getBoundingClientRect();
      const cell = Math.max(4, Math.floor(Math.min(width / GRID_WIDTH, height / GRID_HEIGHT)));
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.style.width = `${cell * GRID_WIDTH}px`;
      canvas.style.height = `${cell * GRID_HEIGHT}px`;
      canvas.width = Math.round(cell * GRID_WIDTH * dpr);
      canvas.height = Math.round(cell * GRID_HEIGHT * dpr);
      sizeRef.current = { cell, dpr };
    };
    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(wrap);
    return () => ro.disconnect();
  }, []);

  // Bucle de dibujo: lee el estado de las refs en cada frame (sin estado de React).
  useEffect(() => {
    let raf = 0;
    const draw = (time: number) => {
      raf = requestAnimationFrame(draw);
      const canvas = canvasRef.current;
      const state = stateRef.current;
      const ctx = canvas?.getContext("2d");
      const { cell, dpr } = sizeRef.current;
      if (!canvas || !ctx || !state || cell === 0) return;

      const w = state.width * cell;
      const h = state.height * cell;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.fillStyle = "#050510";
      ctx.fillRect(0, 0, w, h);

      // Cuadrícula tenue.
      ctx.strokeStyle = "rgba(80, 80, 160, 0.12)";
      ctx.lineWidth = 1;
      ctx.beginPath();
      for (let x = 1; x < state.width; x++) {
        ctx.moveTo(x * cell + 0.5, 0);
        ctx.lineTo(x * cell + 0.5, h);
      }
      for (let y = 1; y < state.height; y++) {
        ctx.moveTo(0, y * cell + 0.5);
        ctx.lineTo(w, y * cell + 0.5);
      }
      ctx.stroke();

      // Comida con pulso.
      const pulse = 0.32 + Math.sin(time / 180) * 0.05;
      ctx.fillStyle = "#fde68a";
      ctx.shadowColor = "rgba(253, 230, 138, 0.9)";
      ctx.shadowBlur = cell * 0.6;
      for (const f of state.food) {
        ctx.beginPath();
        ctx.arc((f.x + 0.5) * cell, (f.y + 0.5) * cell, cell * pulse, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.shadowBlur = 0;

      // Serpientes vivas.
      const pad = Math.max(1, cell * 0.08);
      for (const s of state.snakes) {
        if (!s.alive) continue;
        const color = colorsRef.current?.get(s.id) ?? "#ffffff";
        ctx.fillStyle = color;
        for (let i = s.body.length - 1; i >= 1; i--) {
          const p = s.body[i];
          ctx.globalAlpha = 0.65 + 0.35 * (1 - i / s.body.length);
          ctx.beginPath();
          ctx.roundRect(p.x * cell + pad, p.y * cell + pad, cell - pad * 2, cell - pad * 2, cell * 0.25);
          ctx.fill();
        }
        ctx.globalAlpha = 1;
        const head = s.body[0];
        ctx.shadowColor = color;
        ctx.shadowBlur = cell * 0.8;
        ctx.beginPath();
        ctx.roundRect(head.x * cell + pad / 2, head.y * cell + pad / 2, cell - pad, cell - pad, cell * 0.3);
        ctx.fill();
        ctx.shadowBlur = 0;
        // Ojos según la dirección.
        const [ax, ay, bx, by] = EYE_OFFSET[s.dir];
        ctx.fillStyle = "#07071a";
        const r = Math.max(1, cell * 0.11);
        ctx.beginPath();
        ctx.arc((head.x + ax) * cell, (head.y + ay) * cell, r, 0, Math.PI * 2);
        ctx.arc((head.x + bx) * cell, (head.y + by) * cell, r, 0, Math.PI * 2);
        ctx.fill();
      }
    };
    raf = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(raf);
  }, [stateRef, colorsRef]);

  return (
    <div ref={wrapRef} className="absolute inset-0 flex items-center justify-center">
      <div className="relative">
        <canvas
          ref={canvasRef}
          className="block rounded-xl border border-[#2a2a5a] shadow-[0_0_40px_rgba(60,60,180,0.25)]"
        />
        {children}
      </div>
    </div>
  );
}
