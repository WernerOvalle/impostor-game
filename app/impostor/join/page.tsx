"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import OnlineView from "@/components/impostor-online/OnlineView";
import { parseOnlineState, type OnlineState, type VoteMessage } from "@/lib/impostor/online";
import { getClientId, loadStoredName, storeName } from "@/lib/net/clientId";
import { isValidRoomCode, normalizeRoomCode, ROOM_CODE_LENGTH } from "@/lib/net/roomCode";
import { MAX_NAME_LENGTH, sanitizeName } from "@/lib/net/sanitize";
import { useControllerConnection } from "@/lib/net/useControllerConnection";
import { useWakeLock } from "@/lib/useWakeLock";

const GAME = "impostor";

type Join = { code: string; name: string; clientId: string };

export default function ImpostorJoinPage() {
  const [ready, setReady] = useState(false);
  const [code, setCode] = useState("");
  const [codeLocked, setCodeLocked] = useState(false);
  const [name, setName] = useState("");
  const [formError, setFormError] = useState("");
  const [join, setJoin] = useState<Join | null>(null);
  const [state, setState] = useState<{ value: OnlineState; receivedAt: number } | null>(null);
  const lastPhaseRef = useRef<string | null>(null);

  // El código llega por el QR (?room=XXXXXX).
  useEffect(() => {
    const room = normalizeRoomCode(new URLSearchParams(window.location.search).get("room") ?? "");
    if (isValidRoomCode(room)) {
      setCode(room);
      setCodeLocked(true);
    }
    setName(sanitizeName(loadStoredName(GAME)));
    setReady(true);
  }, []);

  const onMessage = useCallback((msg: OnlineState) => {
    // Vibración corta al recibir el rol y al ver el resultado.
    if (msg.phase !== lastPhaseRef.current && (msg.phase === "playing" || msg.phase === "result")) {
      try {
        navigator.vibrate?.(msg.phase === "playing" ? [80] : [120, 60, 120]);
      } catch {
        // Sin vibración.
      }
    }
    lastPhaseRef.current = msg.phase;
    setState({ value: msg, receivedAt: Date.now() });
  }, []);

  const { status, error, send, retry } = useControllerConnection<OnlineState>({
    game: GAME,
    join,
    parseMessage: parseOnlineState,
    onMessage,
  });

  useWakeLock(status === "connected");

  const vote = useCallback(
    (seat: number) => {
      const msg: VoteMessage = { type: "vote", seat };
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
    setState(null);
    lastPhaseRef.current = null;
    setJoin({ code, name: clean, clientId: getClientId(GAME) });
  };

  const leave = () => {
    setJoin(null);
    setState(null);
  };

  const current = state?.value ?? null;

  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-md flex-col gap-4 px-4 pb-10 pt-16">
      <h1
        className="text-center text-2xl font-black uppercase tracking-widest text-red-500 text-glow-red"
        style={{ fontFamily: "var(--font-orbitron)" }}
      >
        Impostor
      </h1>

      {!ready ? null : !join ? (
        <form onSubmit={submit} className="glass-panel flex flex-col gap-5 rounded-3xl p-6 animate-slide-up">
          <p className="text-center text-sm font-bold uppercase tracking-widest text-gray-400">Unirme a la sala</p>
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
              className="rounded-2xl border border-[#2a2a5a] bg-[#050510] px-4 py-4 text-center text-2xl font-black tracking-[0.4em] text-white outline-none focus:border-red-500"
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
              className="rounded-2xl border border-[#2a2a5a] bg-[#050510] px-4 py-4 text-lg text-white outline-none focus:border-red-500"
            />
          </label>
          {formError && <p className="text-sm text-red-400">{formError}</p>}
          <button
            type="submit"
            className="btn-press rounded-2xl bg-red-600 py-4 text-lg font-black uppercase tracking-widest text-white hover:bg-red-500 glow-red"
          >
            Entrar
          </button>
        </form>
      ) : status === "rejected" || status === "error" ? (
        <div className="flex flex-col items-center gap-5 pt-6 text-center animate-fade-in">
          <span className="text-6xl">⚠️</span>
          <p className="text-xl font-bold text-red-300">{error}</p>
          {status === "error" && (
            <button
              type="button"
              onClick={retry}
              className="btn-press w-full rounded-2xl bg-red-600 py-4 text-lg font-black uppercase tracking-widest text-white"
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
      ) : status !== "connected" || !current ? (
        <div className="flex flex-col items-center gap-2 pt-10 text-center">
          <p className="animate-pulse text-xl font-bold uppercase tracking-widest text-gray-300">
            {status === "reconnecting" ? "Reconectando…" : "Conectando…"}
          </p>
          <p className="text-gray-500">Sala {join.code}</p>
        </div>
      ) : current.phase === "lobby" ? (
        <div className="glass-panel flex flex-col gap-4 rounded-3xl p-6 text-center animate-slide-up">
          <p className="text-4xl">⏳</p>
          <p className="text-xl font-black uppercase tracking-wider text-white" style={{ fontFamily: "var(--font-orbitron)" }}>
            ¡Estás dentro!
          </p>
          <p className="text-sm text-gray-400">Espera a que el anfitrión reparta los roles.</p>
          <ul className="flex flex-col gap-2 text-left">
            {current.players.map((p, i) => (
              <li key={i} className="truncate rounded-xl border border-[#202040] bg-[#0a0a20] px-4 py-2 font-bold text-white">
                {p}
                {i === 0 && <span className="text-xs font-normal text-gray-500"> · anfitrión</span>}
              </li>
            ))}
          </ul>
        </div>
      ) : (
        <OnlineView state={current} receivedAt={state!.receivedAt} onVote={vote} />
      )}
    </main>
  );
}
