"use client";

import { QRCodeSVG } from "qrcode.react";
import { MAX_NAME_LENGTH } from "@/lib/net/sanitize";
import { MAX_PLAYERS, MIN_PLAYERS } from "@/lib/impostor/online";

type LobbyPlayer = { id: string; name: string; isHost: boolean };

type Props = {
  roomCode: string;
  joinUrl: string;
  hostName: string;
  onHostName: (name: string) => void;
  players: LobbyPlayer[];
  impostorCount: number;
  onImpostorCount: (n: number) => void;
  onKick: (id: string) => void;
  onStart: () => void;
};

export default function OnlineLobby({
  roomCode,
  joinUrl,
  hostName,
  onHostName,
  players,
  impostorCount,
  onImpostorCount,
  onKick,
  onStart,
}: Props) {
  const maxImpostors = Math.max(1, players.length - 2);
  const canStart = players.length >= MIN_PLAYERS && players.length <= MAX_PLAYERS && hostName.trim().length > 0;

  return (
    <div className="flex w-full flex-col gap-4 animate-slide-up">
      <div className="glass-panel flex flex-col items-center gap-4 rounded-3xl p-6">
        <p className="text-xs font-bold uppercase tracking-widest text-gray-400">Que escaneen este QR</p>
        <div className="rounded-2xl bg-white p-3">
          <QRCodeSVG value={joinUrl} size={200} level="M" />
        </div>
        <div className="text-center">
          <p className="text-xs font-bold uppercase tracking-widest text-gray-400">Código de sala</p>
          <p
            className="mt-1 text-4xl font-black tracking-[0.25em] text-red-400 text-glow-red"
            style={{ fontFamily: "var(--font-orbitron)" }}
          >
            {roomCode}
          </p>
        </div>
      </div>

      <label className="glass-panel flex flex-col gap-2 rounded-3xl p-5">
        <span className="text-xs font-bold uppercase tracking-widest text-gray-400">Tu nombre (también juegas)</span>
        <input
          value={hostName}
          onChange={(e) => onHostName(e.target.value)}
          maxLength={MAX_NAME_LENGTH}
          autoComplete="nickname"
          placeholder="Nombre…"
          className="rounded-2xl border border-[#2a2a5a] bg-[#050510] px-4 py-3 text-lg text-white outline-none focus:border-red-500"
        />
      </label>

      <div className="glass-panel rounded-3xl p-5">
        <div className="mb-3 flex items-center justify-between">
          <span className="text-xs font-bold uppercase tracking-widest text-gray-400">Jugadores</span>
          <span
            className={`rounded-full px-3 py-1 text-xs font-black ${
              players.length >= MIN_PLAYERS ? "bg-green-500/20 text-green-400" : "bg-[#1a1a3a] text-gray-500"
            }`}
          >
            {players.length} / {MAX_PLAYERS}
          </span>
        </div>
        <ul className="flex flex-col gap-2">
          {players.map((p) => (
            <li key={p.id} className="flex items-center gap-3 rounded-xl border border-[#202040] bg-[#0a0a20] px-4 py-2.5">
              <span className="flex-1 truncate font-bold text-white">{p.name || "…"}</span>
              {p.isHost ? (
                <span className="text-xs font-bold uppercase tracking-widest text-gray-500">Anfitrión</span>
              ) : (
                <button
                  type="button"
                  onClick={() => onKick(p.id)}
                  aria-label={`Expulsar a ${p.name}`}
                  className="btn-press rounded-lg px-2 py-1 text-xs font-bold uppercase tracking-widest text-gray-500 hover:text-red-400"
                >
                  Expulsar
                </button>
              )}
            </li>
          ))}
        </ul>
        {players.length < MIN_PLAYERS && (
          <p className="mt-3 text-center text-sm text-gray-500">
            Faltan {MIN_PLAYERS - players.length} jugador{MIN_PLAYERS - players.length !== 1 ? "es" : ""}.
          </p>
        )}
      </div>

      <div className="glass-panel rounded-3xl p-5">
        <p className="mb-3 text-xs font-bold uppercase tracking-widest text-gray-400">Impostores</p>
        <div className="flex flex-wrap gap-2">
          {Array.from({ length: maxImpostors }, (_, i) => i + 1).map((n) => (
            <button
              key={n}
              type="button"
              onClick={() => onImpostorCount(n)}
              className={`btn-press h-12 w-12 rounded-xl border-2 font-black transition ${
                Math.min(impostorCount, maxImpostors) === n
                  ? "border-red-400 bg-red-600 text-white glow-red"
                  : "border-[#2a2a5a] bg-[#0a0a20] text-gray-400"
              }`}
            >
              {n}
            </button>
          ))}
        </div>
      </div>

      <button
        type="button"
        onClick={onStart}
        disabled={!canStart}
        className={`btn-press w-full rounded-2xl py-5 text-lg font-black uppercase tracking-widest transition ${
          canStart ? "bg-red-600 text-white hover:bg-red-500 glow-red pulse-glow" : "cursor-not-allowed border-2 border-[#1e1e40] bg-[#0a0a1a] text-gray-600"
        }`}
        style={{ fontFamily: "var(--font-orbitron)" }}
      >
        {!hostName.trim() ? "Escribe tu nombre" : canStart ? "▶ Repartir roles" : `Mínimo ${MIN_PLAYERS} jugadores`}
      </button>
    </div>
  );
}
