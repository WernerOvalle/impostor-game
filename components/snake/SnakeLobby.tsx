"use client";

import { QRCodeSVG } from "qrcode.react";
import type { RoomPlayer } from "@/lib/net/useHostRoom";
import { SNAKE_COLORS } from "@/lib/snake/colors";

type Props = {
  roomCode: string;
  joinUrl: string;
  players: RoomPlayer[];
  colorIndexOf: (id: string) => number;
  minPlayers: number;
  maxPlayers: number;
  onStart: () => void;
  onKick: (id: string) => void;
};

export default function SnakeLobby({ roomCode, joinUrl, players, colorIndexOf, minPlayers, maxPlayers, onStart, onKick }: Props) {
  const connected = players.filter((p) => p.connected);
  const canStart = connected.length >= minPlayers && connected.length <= maxPlayers;

  return (
    <div className="grid w-full max-w-7xl grid-cols-1 gap-8 lg:grid-cols-[auto_1fr] animate-slide-up">
      {/* Código + QR */}
      <div className="glass-panel flex flex-col items-center gap-6 rounded-3xl p-8">
        <p className="text-sm font-bold uppercase tracking-widest text-gray-400">Escanea para unirte</p>
        <div className="rounded-2xl bg-white p-4">
          <QRCodeSVG value={joinUrl} size={280} level="M" />
        </div>
        <div className="text-center">
          <p className="text-sm font-bold uppercase tracking-widest text-gray-400">Código de sala</p>
          <p
            className="mt-2 text-6xl font-black tracking-[0.25em] text-green-400 text-glow-green"
            style={{ fontFamily: "var(--font-orbitron)" }}
          >
            {roomCode}
          </p>
        </div>
      </div>

      {/* Jugadores */}
      <div className="glass-panel flex flex-col rounded-3xl p-8">
        <div className="mb-6 flex items-center justify-between">
          <p className="text-xl font-bold uppercase tracking-widest text-gray-300">Jugadores</p>
          <span
            className={`rounded-full px-4 py-1.5 text-lg font-black ${canStart ? "bg-green-500/20 text-green-400" : "bg-[#1a1a3a] text-gray-500"}`}
          >
            {connected.length} / {maxPlayers}
          </span>
        </div>

        {players.length === 0 ? (
          <div className="flex flex-1 flex-col items-center justify-center gap-4 py-12 text-center">
            <span className="text-6xl opacity-30">📱</span>
            <p className="max-w-md text-xl text-gray-500">
              Escanea el QR con tu teléfono o abre el menú en él e ingresa el código.
            </p>
          </div>
        ) : (
          <ul className="grid flex-1 content-start grid-cols-1 gap-3 xl:grid-cols-2">
            {players.map((p) => {
              const color = SNAKE_COLORS[colorIndexOf(p.id)] ?? SNAKE_COLORS[0];
              return (
                <li
                  key={p.id}
                  className="flex items-center gap-4 rounded-2xl border border-[#202040] bg-[#0a0a20] px-5 py-4"
                >
                  <span
                    className="h-8 w-8 shrink-0 rounded-lg"
                    style={{ background: color.hex, boxShadow: `0 0 14px ${color.hex}` }}
                    aria-hidden
                  />
                  <span className="flex-1 truncate text-2xl font-bold text-white">{p.name}</span>
                  {!p.connected && <span className="text-sm text-yellow-400">desconectado</span>}
                  <button
                    type="button"
                    onClick={() => onKick(p.id)}
                    className="btn-press rounded-xl px-3 py-2 text-sm font-bold uppercase tracking-widest text-gray-500 transition hover:bg-red-950/40 hover:text-red-400"
                    aria-label={`Expulsar a ${p.name}`}
                  >
                    Expulsar
                  </button>
                </li>
              );
            })}
          </ul>
        )}

        <button
          type="button"
          onClick={onStart}
          disabled={!canStart}
          className={`btn-press mt-6 w-full rounded-2xl py-6 text-2xl font-black uppercase tracking-widest transition ${
            canStart
              ? "bg-green-600 text-white hover:bg-green-500 glow-green border border-green-400/50"
              : "cursor-not-allowed border-2 border-[#1e1e40] bg-[#0a0a1a] text-gray-600"
          }`}
          style={{ fontFamily: "var(--font-orbitron)" }}
        >
          {canStart ? "▶ Empezar" : `Mínimo ${minPlayers} jugadores`}
        </button>
        <p className="mt-4 text-center text-base text-gray-400">
          Si sales por un borde, reapareces por el lado contrario.
        </p>
      </div>
    </div>
  );
}
