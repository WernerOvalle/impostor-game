"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { GAMES } from "@/lib/games";
import { useIsPhone } from "@/lib/device";
import { isValidRoomCode, normalizeRoomCode, ROOM_CODE_LENGTH } from "@/lib/net/roomCode";

const JOINABLE = GAMES.filter((g) => g.joinPath);

function JoinRoom() {
  const router = useRouter();
  const [code, setCode] = useState("");
  const [gameId, setGameId] = useState(JOINABLE[0]?.id ?? "");
  const game = JOINABLE.find((g) => g.id === gameId);
  const valid = isValidRoomCode(code) && !!game;

  const join = () => {
    if (!valid || !game?.joinPath) return;
    router.push(`${game.joinPath}?room=${encodeURIComponent(code)}`);
  };

  return (
    <div className="glass-panel w-full rounded-3xl p-6 animate-slide-up">
      <p className="mb-3 text-xs font-bold uppercase tracking-widest text-gray-400">Unirme a una sala</p>
      {JOINABLE.length > 1 && (
        <div className="mb-3 flex flex-wrap gap-2">
          {JOINABLE.map((g) => (
            <button
              key={g.id}
              type="button"
              onClick={() => setGameId(g.id)}
              className={`btn-press rounded-full border px-3 py-1.5 text-xs font-bold uppercase tracking-widest transition ${
                g.id === gameId ? "border-white/40 bg-white/10 text-white" : "border-[#2a2a5a] text-gray-500"
              }`}
            >
              {g.emoji} {g.title}
            </button>
          ))}
        </div>
      )}
      <form
        className="flex gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          join();
        }}
      >
        <input
          value={code}
          onChange={(e) => setCode(normalizeRoomCode(e.target.value))}
          placeholder="CÓDIGO"
          inputMode="text"
          autoCapitalize="characters"
          autoComplete="off"
          spellCheck={false}
          maxLength={ROOM_CODE_LENGTH}
          aria-label="Código de sala"
          className="min-w-0 flex-1 rounded-2xl border border-[#2a2a5a] bg-[#050510] px-4 py-4 text-center text-2xl font-black uppercase tracking-[0.4em] text-white outline-none transition placeholder:text-gray-700 focus:border-green-500"
          style={{ fontFamily: "var(--font-orbitron)" }}
        />
        <button
          type="submit"
          disabled={!valid}
          className={`btn-press shrink-0 rounded-2xl px-5 text-sm font-black uppercase tracking-widest transition ${
            valid ? "bg-green-600 text-white hover:bg-green-500 glow-green" : "bg-[#0a0a1a] text-gray-600"
          }`}
        >
          Entrar
        </button>
      </form>
      <p className="mt-3 text-xs text-gray-500">También puedes escanear el QR que aparece en la pantalla.</p>
    </div>
  );
}

export default function Home() {
  const isPhone = useIsPhone();

  return (
    <main className="min-h-screen min-h-dvh flex flex-col items-center justify-center px-4 py-12">
      <div className="w-full max-w-4xl flex flex-col items-center gap-8">
        <div className="text-center animate-slide-up">
          <h1
            className="text-4xl sm:text-6xl font-black uppercase tracking-widest text-white"
            style={{ fontFamily: "var(--font-orbitron)", textShadow: "0 0 24px rgba(120,120,255,0.45)" }}
          >
            Sala de juegos
          </h1>
          <p className="mt-3 text-xs sm:text-sm font-semibold uppercase tracking-widest text-gray-400">
            Elige un juego para empezar
          </p>
        </div>

        {isPhone && JOINABLE.length > 0 && (
          <div className="w-full max-w-md">
            <JoinRoom />
          </div>
        )}

        <div className="grid w-full grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {GAMES.map((g, i) => (
            <Link
              key={g.id}
              href={g.href}
              className={`card btn-press group flex flex-col gap-3 rounded-3xl p-7 transition animate-slide-up ${g.accent.border} ${g.accent.glow}`}
              style={{ animationDelay: `${0.05 * (i + 1)}s` }}
            >
              <span className="text-5xl select-none" aria-hidden>
                {g.emoji}
              </span>
              <span
                className={`text-2xl sm:text-3xl font-black uppercase tracking-widest ${g.accent.text}`}
                style={{ fontFamily: "var(--font-orbitron)" }}
              >
                {g.title}
              </span>
              <span className="text-sm text-gray-300">{g.description}</span>
              <span className="mt-auto pt-2 text-xs font-bold uppercase tracking-widest text-gray-500">{g.players}</span>
            </Link>
          ))}
        </div>

        <p className="text-gray-600 text-xs tracking-widest uppercase font-semibold">Made by Werner Ovalle</p>
      </div>
    </main>
  );
}
