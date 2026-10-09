"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import BackToMenu from "@/components/BackToMenu";
import DPad from "@/components/snake/DPad";
import { getClientId, loadStoredName, storeName } from "@/lib/net/clientId";
import { isValidRoomCode, normalizeRoomCode, ROOM_CODE_LENGTH } from "@/lib/net/roomCode";
import { MAX_NAME_LENGTH, sanitizeName } from "@/lib/net/sanitize";
import { useControllerConnection } from "@/lib/net/useControllerConnection";
import { SNAKE_COLORS } from "@/lib/snake/colors";
import type { Dir } from "@/lib/snake/engine";
import { parseYouMessage, type DirMessage, type YouMessage } from "@/lib/snake/protocol";

const GAME = "snake";

type Join = { code: string; name: string; clientId: string };

function vibrate(pattern: number[]) {
  try {
    navigator.vibrate?.(pattern);
  } catch {
    // Sin soporte de vibración.
  }
}

/** Mantiene la pantalla encendida mientras haya conexión (requiere HTTPS). */
function useWakeLock(active: boolean) {
  useEffect(() => {
    if (!active || !("wakeLock" in navigator)) return;
    let lock: WakeLockSentinel | null = null;
    let cancelled = false;
    const request = async () => {
      try {
        const l = await navigator.wakeLock.request("screen");
        if (cancelled) void l.release();
        else lock = l;
      } catch {
        // Denegado (ahorro de batería, http, etc.): seguimos sin él.
      }
    };
    const onVisible = () => {
      if (document.visibilityState === "visible") void request();
    };
    void request();
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      cancelled = true;
      document.removeEventListener("visibilitychange", onVisible);
      void lock?.release().catch(() => {});
    };
  }, [active]);
}

function statusText(you: YouMessage | null): { title: string; detail: string } {
  if (!you) return { title: "Conectado", detail: "Esperando a la pantalla…" };
  switch (you.phase) {
    case "lobby":
      return { title: "¡Estás dentro!", detail: "Espera a que la pantalla inicie la partida." };
    case "countdown":
      return { title: "¡Prepárate!", detail: "La partida está por empezar." };
    case "playing":
      return you.alive
        ? { title: "¡A jugar!", detail: "Mira la pantalla y esquiva a todos." }
        : { title: "Eliminado 💀", detail: "Espera a que termine la ronda." };
    case "ended":
      if (you.winner) return { title: "¡Ganaste! 🏆", detail: "Fuiste la última serpiente viva." };
      return { title: you.place ? `Puesto ${you.place}` : "Fin de la ronda", detail: "Mira los resultados en la pantalla." };
  }
}

export default function SnakeControllerPage() {
  const [ready, setReady] = useState(false);
  const [code, setCode] = useState("");
  const [codeLocked, setCodeLocked] = useState(false);
  const [name, setName] = useState("");
  const [formError, setFormError] = useState("");
  const [join, setJoin] = useState<Join | null>(null);
  const [you, setYou] = useState<YouMessage | null>(null);
  const prevYouRef = useRef<YouMessage | null>(null);

  // El código llega por el QR (?room=XXXXXX). Se lee en el navegador, sin SSR.
  useEffect(() => {
    const room = normalizeRoomCode(new URLSearchParams(window.location.search).get("room") ?? "");
    if (isValidRoomCode(room)) {
      setCode(room);
      setCodeLocked(true);
    }
    setName(sanitizeName(loadStoredName(GAME)));
    setReady(true);
  }, []);

  const onMessage = useCallback((msg: YouMessage) => {
    const prev = prevYouRef.current;
    if (prev?.alive && !msg.alive && (msg.phase === "playing" || msg.phase === "ended")) vibrate([250, 100, 250]);
    if (msg.winner && !prev?.winner) vibrate([100, 60, 100, 60, 400]);
    prevYouRef.current = msg;
    setYou(msg);
  }, []);

  const { status, error, send, retry } = useControllerConnection<YouMessage>({
    game: GAME,
    join,
    parseMessage: parseYouMessage,
    onMessage,
  });

  useWakeLock(status === "connected");

  const onDir = useCallback(
    (dir: Dir) => {
      const msg: DirMessage = { type: "dir", dir };
      send(msg);
    },
    [send]
  );

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const clean = sanitizeName(name);
    if (!isValidRoomCode(code)) return setFormError(`El código tiene ${ROOM_CODE_LENGTH} caracteres.`);
    if (!clean) return setFormError("Escribe tu nombre.");
    storeName(GAME, clean);
    setName(clean);
    setFormError("");
    prevYouRef.current = null;
    setYou(null);
    setJoin({ code, name: clean, clientId: getClientId(GAME) });
  };

  const leave = () => {
    setJoin(null);
    setYou(null);
    prevYouRef.current = null;
  };

  const color = you ? SNAKE_COLORS[you.color] : null;
  const accent = color?.hex ?? "#22c55e";
  const canMove = status === "connected" && you?.phase === "playing" && you.alive;
  const { title, detail } = statusText(you);

  return (
    <div
      // Solo h-dvh: con h-screen (100vh) la página medía más que el área visible.
      // En teléfonos se reserva espacio abajo porque algunas barras (p. ej. la inferior de Brave)
      // se dibujan encima de la página sin reducir el viewport y tapaban la flecha de abajo.
      className={`flex h-dvh flex-col overscroll-none px-4 pt-3 pb-[max(1.25rem,env(safe-area-inset-bottom))] pointer-coarse:pb-[max(5rem,calc(env(safe-area-inset-bottom)+1rem))] select-none ${
        join ? "overflow-hidden" : "overflow-y-auto"
      }`}
      style={{ touchAction: join ? "none" : "auto" }}
    >
      {/* Aviso en horizontal: el mando se usa en vertical */}
      <div className="fixed inset-0 z-50 hidden flex-col items-center justify-center gap-4 bg-[#07071a] text-center pointer-coarse:landscape:flex">
        <span className="text-6xl">📱</span>
        <p className="text-xl font-bold">Gira el teléfono a vertical</p>
      </div>

      <header className="flex shrink-0 items-center justify-between gap-3">
        <BackToMenu />
        <span className="text-sm font-black uppercase tracking-widest text-green-400" style={{ fontFamily: "var(--font-orbitron)" }}>
          🐍 Mando
        </span>
      </header>

      {!ready ? null : !join ? (
        /* ── Formulario de ingreso ── */
        <form onSubmit={submit} className="glass-panel mx-auto mt-8 flex w-full max-w-md flex-col gap-5 rounded-3xl p-6 animate-slide-up">
          <h1 className="text-center text-2xl font-black uppercase tracking-widest" style={{ fontFamily: "var(--font-orbitron)" }}>
            Unirme
          </h1>
          <label className="flex flex-col gap-2">
            <span className="text-xs font-bold uppercase tracking-widest text-gray-400">Código de sala</span>
            <input
              value={code}
              onChange={(e) => setCode(normalizeRoomCode(e.target.value))}
              readOnly={codeLocked}
              onClick={() => setCodeLocked(false)}
              autoCapitalize="characters"
              autoComplete="off"
              spellCheck={false}
              maxLength={ROOM_CODE_LENGTH}
              placeholder="CÓDIGO"
              className="rounded-2xl border border-[#2a2a5a] bg-[#050510] px-4 py-4 text-center text-2xl font-black tracking-[0.4em] text-white outline-none focus:border-green-500"
              style={{ fontFamily: "var(--font-orbitron)" }}
            />
          </label>
          <label className="flex flex-col gap-2">
            <span className="text-xs font-bold uppercase tracking-widest text-gray-400">Tu nombre</span>
            <input
              value={name}
              onChange={(e) => setName(e.target.value)}
              maxLength={MAX_NAME_LENGTH}
              autoComplete="nickname"
              placeholder="Nombre…"
              autoFocus={codeLocked}
              className="rounded-2xl border border-[#2a2a5a] bg-[#050510] px-4 py-4 text-lg text-white outline-none focus:border-green-500"
            />
          </label>
          {formError && <p className="text-sm text-red-400">{formError}</p>}
          <button
            type="submit"
            className="btn-press rounded-2xl bg-green-600 py-4 text-lg font-black uppercase tracking-widest text-white hover:bg-green-500 glow-green"
          >
            Entrar
          </button>
        </form>
      ) : status === "rejected" || status === "error" ? (
        /* ── Errores: sala no encontrada, llena, iniciada, conexión perdida ── */
        <div className="mx-auto mt-10 flex w-full max-w-md flex-col items-center gap-5 text-center animate-fade-in">
          <span className="text-6xl">⚠️</span>
          <p className="text-xl font-bold text-red-300">{error}</p>
          {status === "error" && (
            <button
              type="button"
              onClick={retry}
              className="btn-press w-full rounded-2xl bg-green-600 py-4 text-lg font-black uppercase tracking-widest text-white"
            >
              Reintentar
            </button>
          )}
          <button
            type="button"
            onClick={leave}
            className="btn-press w-full rounded-2xl border-2 border-[#2a2a5a] py-4 text-lg font-black uppercase tracking-widest text-gray-300"
          >
            Cambiar código o nombre
          </button>
        </div>
      ) : status !== "connected" ? (
        <div className="flex flex-1 flex-col items-center justify-center gap-3 text-center">
          <p className="animate-pulse text-2xl font-bold uppercase tracking-widest text-gray-300">
            {status === "reconnecting" ? "Reconectando…" : "Conectando…"}
          </p>
          <p className="text-gray-500">Sala {join.code}</p>
        </div>
      ) : (
        /* ── Mando: color, estado y flechas (nunca el tablero) ── */
        <div className="flex min-h-0 flex-1 flex-col items-center gap-3 pt-3 [@media(max-height:700px)]:gap-2 [@media(max-height:700px)]:pt-1">
          <div className="flex w-full max-w-md shrink-0 flex-col items-center gap-3 [@media(max-height:700px)]:gap-2">
            <div className="flex items-center gap-3">
              <span className="h-10 w-10 rounded-xl" style={{ background: accent, boxShadow: `0 0 20px ${accent}` }} aria-hidden />
              <div>
                <p className="max-w-[14rem] truncate text-2xl font-black text-white">{join.name}</p>
                {color && <p className="text-xs font-bold uppercase tracking-widest" style={{ color: accent }}>{color.name}</p>}
              </div>
            </div>
            <div className="card w-full rounded-2xl p-4 text-center [@media(max-height:700px)]:p-2">
              <p className="text-2xl font-black uppercase tracking-wider [@media(max-height:700px)]:text-xl" style={{ fontFamily: "var(--font-orbitron)", color: accent }}>
                {title}
              </p>
              <p className="mt-1 text-sm text-gray-400 [@media(max-height:620px)]:hidden">{detail}</p>
              {you && you.phase !== "lobby" && (
                <p className="mt-2 text-lg font-black text-yellow-300 [@media(max-height:700px)]:mt-0">{you.score} pts</p>
              )}
            </div>
          </div>
          {/* El D-pad usa el espacio restante: se encoge si la pantalla es baja y nunca queda tapado. */}
          <div className="flex min-h-0 w-full flex-1 items-center justify-center" style={{ containerType: "size" }}>
            <DPad onDir={onDir} disabled={!canMove} color={accent} />
          </div>
        </div>
      )}
    </div>
  );
}
