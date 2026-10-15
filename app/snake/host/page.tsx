"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { QRCodeSVG } from "qrcode.react";
import BackToMenu from "@/components/BackToMenu";
import FullscreenButton from "@/components/FullscreenButton";
import SnakeBoard from "@/components/snake/SnakeBoard";
import SnakeLobby from "@/components/snake/SnakeLobby";
import SnakeResults from "@/components/snake/SnakeResults";
import { useHostRoom } from "@/lib/net/useHostRoom";
import { SNAKE_COLORS } from "@/lib/snake/colors";
import { createGame, queueDirection, ranking, step, TICK_MS, type GameState } from "@/lib/snake/engine";
import { parseDirMessage, type DirMessage, type SnakePhase, type YouMessage } from "@/lib/snake/protocol";

const GAME = "snake";
const MIN_PLAYERS = 2;
const MAX_PLAYERS = 8;
const COUNTDOWN_SECONDS = 3;

export default function SnakeHostPage() {
  const [phase, setPhase] = useState<SnakePhase>("lobby");
  const [countdown, setCountdown] = useState(COUNTDOWN_SECONDS);
  // Se incrementa solo con eventos (comer, morir), nunca por tick.
  const [, setHudVersion] = useState(0);

  // Estado del juego en refs: el host es la única autoridad y no re-renderiza por tick.
  const phaseRef = useRef<SnakePhase>("lobby");
  const stateRef = useRef<GameState | null>(null);
  const colorIndexRef = useRef(new Map<string, number>());
  const colorsRef = useRef(new Map<string, string>());
  const namesRef = useRef(new Map<string, string>());
  const sendRef = useRef<(id: string, msg: unknown) => void>(() => {});

  const colorIndexOf = useCallback((id: string) => colorIndexRef.current.get(id) ?? 0, []);
  const nameOf = useCallback((id: string) => namesRef.current.get(id) ?? "?", []);

  /** Estado personal de un mando (también se reenvía con cada latido). */
  const buildYou = useCallback((id: string): YouMessage => {
    const state = stateRef.current;
    const snake = state?.snakes.find((s) => s.id === id);
    const currentPhase = phaseRef.current;
    const place =
      currentPhase === "ended" && state ? (ranking(state).find((r) => r.id === id)?.place ?? null) : null;
    const msg: YouMessage = {
      type: "you",
      color: colorIndexRef.current.get(id) ?? 0,
      phase: currentPhase,
      alive: snake ? snake.alive : currentPhase === "lobby",
      score: snake?.score ?? 0,
      place,
      winner: !!state && state.over && state.winnerId === id,
    };
    return msg;
  }, []);

  /** Envía a un mando su estado personal. */
  const sendYou = useCallback((id: string) => sendRef.current(id, buildYou(id)), [buildYou]);

  const room = useHostRoom<DirMessage>({
    game: GAME,
    maxPlayers: MAX_PLAYERS,
    parseMessage: parseDirMessage,
    snapshot: buildYou,
    onMessage: (id, msg) => {
      const state = stateRef.current;
      if (phaseRef.current === "playing" && state) queueDirection(state, id, msg.dir);
    },
    onJoin: (player) => {
      namesRef.current.set(player.id, player.name);
      if (!colorIndexRef.current.has(player.id)) {
        const used = new Set(colorIndexRef.current.values());
        const free = SNAKE_COLORS.findIndex((_, i) => !used.has(i));
        const index = free === -1 ? 0 : free;
        colorIndexRef.current.set(player.id, index);
        colorsRef.current.set(player.id, SNAKE_COLORS[index].hex);
      }
      sendYou(player.id);
      setHudVersion((v) => v + 1);
    },
    onLeave: (player, removed) => {
      if (removed) {
        colorIndexRef.current.delete(player.id);
        colorsRef.current.delete(player.id);
      }
      setHudVersion((v) => v + 1);
    },
  });

  const { send, setLocked, players } = room;
  useEffect(() => {
    sendRef.current = send;
  }, [send]);

  const goTo = useCallback(
    (next: SnakePhase) => {
      phaseRef.current = next;
      setPhase(next);
      for (const id of colorIndexRef.current.keys()) sendYou(id);
    },
    [sendYou]
  );

  const connectedIds = players.filter((p) => p.connected).map((p) => p.id);
  const canStart = connectedIds.length >= MIN_PLAYERS && connectedIds.length <= MAX_PLAYERS;

  const startRound = () => {
    if (!canStart) return;
    setLocked(true); // la sala se cierra salvo reconexiones
    stateRef.current = createGame(connectedIds);
    setCountdown(COUNTDOWN_SECONDS);
    goTo("countdown");
  };

  const backToLobby = () => {
    stateRef.current = null;
    setLocked(false);
    goTo("lobby");
  };

  // Cuenta regresiva 3-2-1.
  useEffect(() => {
    if (phase !== "countdown") return;
    let remaining = COUNTDOWN_SECONDS;
    const id = setInterval(() => {
      remaining -= 1;
      if (remaining <= 0) {
        clearInterval(id);
        goTo("playing");
      } else {
        setCountdown(remaining);
      }
    }, 1000);
    return () => clearInterval(id);
  }, [phase, goTo]);

  // Bucle de juego: ~8 ticks/s. Solo los eventos provocan re-render o mensajes.
  useEffect(() => {
    if (phase !== "playing") return;
    const id = setInterval(() => {
      const state = stateRef.current;
      if (!state) return;
      const res = step(state);
      for (const pid of new Set([...res.ate, ...res.died])) sendYou(pid);
      if (res.ended) {
        clearInterval(id);
        goTo("ended");
      } else if (res.ate.length > 0 || res.died.length > 0) {
        setHudVersion((v) => v + 1);
      }
    }, TICK_MS);
    return () => clearInterval(id);
  }, [phase, goTo, sendYou]);

  const joinUrl = room.roomCode ? `${window.location.origin}/snake/controller?room=${room.roomCode}` : "";
  const state = stateRef.current;
  const connected = new Set(connectedIds);

  return (
    <div className="flex h-dvh flex-col overflow-hidden">
      {/* Barra superior */}
      <header className="flex shrink-0 items-center justify-between gap-4 px-6 py-4">
        <BackToMenu />
        <h1
          className="text-3xl font-black uppercase tracking-widest text-green-400 text-glow-green"
          style={{ fontFamily: "var(--font-orbitron)" }}
        >
          🐍 Snake
        </h1>
        <FullscreenButton />
      </header>

      {room.warning && (
        <p className="mx-6 mb-2 rounded-xl bg-yellow-900/30 px-4 py-2 text-center text-lg text-yellow-300">{room.warning}</p>
      )}

      {room.status === "error" ? (
        <div className="flex flex-1 flex-col items-center justify-center gap-6 px-6 text-center">
          <p className="text-3xl font-bold text-red-400">{room.error}</p>
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="btn-press rounded-2xl bg-red-600 px-8 py-4 text-xl font-black uppercase tracking-widest text-white hover:bg-red-500"
          >
            Reintentar
          </button>
        </div>
      ) : room.status === "starting" || !room.roomCode ? (
        <div className="flex flex-1 items-center justify-center">
          <p className="animate-pulse text-3xl font-bold uppercase tracking-widest text-gray-400">Creando sala…</p>
        </div>
      ) : phase === "lobby" ? (
        <main className="flex flex-1 items-start justify-center overflow-y-auto px-6 pb-8 lg:items-center">
          <SnakeLobby
            roomCode={room.roomCode}
            joinUrl={joinUrl}
            players={players}
            colorIndexOf={colorIndexOf}
            minPlayers={MIN_PLAYERS}
            maxPlayers={MAX_PLAYERS}
            onStart={startRound}
            onKick={room.kick}
          />
        </main>
      ) : (
        <main className="flex min-h-0 flex-1 gap-6 px-6 pb-6">
          <div className="relative min-h-0 min-w-0 flex-1">
            <SnakeBoard stateRef={stateRef} colorsRef={colorsRef}>
              {phase === "countdown" && (
                <div className="absolute inset-0 flex items-center justify-center rounded-xl bg-[#07071a]/50">
                  <span
                    key={countdown}
                    className="text-[10rem] font-black text-white animate-slide-up"
                    style={{ fontFamily: "var(--font-orbitron)", textShadow: "0 0 40px rgba(34,197,94,0.8)" }}
                  >
                    {countdown}
                  </span>
                </div>
              )}
            </SnakeBoard>
            {phase === "ended" && state && (
              <SnakeResults
                ranking={ranking(state)}
                winnerId={state.winnerId}
                nameOf={nameOf}
                colorIndexOf={colorIndexOf}
                canReplay={canStart}
                onReplay={startRound}
                onLobby={backToLobby}
              />
            )}
          </div>

          {/* Marcador + código (para reconectar) */}
          <aside className="glass-panel flex w-72 shrink-0 flex-col gap-4 overflow-y-auto rounded-3xl p-5 xl:w-80">
            <p className="text-sm font-bold uppercase tracking-widest text-gray-400">Marcador</p>
            <ul className="flex flex-col gap-2">
              {state?.snakes.map((s) => {
                const color = SNAKE_COLORS[colorIndexOf(s.id)] ?? SNAKE_COLORS[0];
                return (
                  <li
                    key={s.id}
                    className={`flex items-center gap-3 rounded-xl bg-[#0a0a20] px-3 py-2 ${s.alive ? "" : "opacity-40"}`}
                  >
                    <span className="h-5 w-5 shrink-0 rounded-md" style={{ background: color.hex }} aria-hidden />
                    <span className={`flex-1 truncate text-xl font-bold ${s.alive ? "text-white" : "line-through text-gray-400"}`}>
                      {nameOf(s.id)}
                    </span>
                    {!connected.has(s.id) && <span title="Desconectado">📵</span>}
                    <span className="text-xl font-black text-yellow-300">{s.score}</span>
                  </li>
                );
              })}
            </ul>
            <div className="mt-auto flex flex-col items-center gap-2 pt-4">
              <div className="rounded-xl bg-white p-2">
                <QRCodeSVG value={joinUrl} size={120} level="M" />
              </div>
              <p className="text-xs uppercase tracking-widest text-gray-500">Código</p>
              <p
                className="text-3xl font-black tracking-[0.2em] text-green-400"
                style={{ fontFamily: "var(--font-orbitron)" }}
              >
                {room.roomCode}
              </p>
            </div>
          </aside>
        </main>
      )}
    </div>
  );
}
