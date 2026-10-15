"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import OnlineLobby from "@/components/impostor-online/OnlineLobby";
import OnlineView from "@/components/impostor-online/OnlineView";
import { assignRoles } from "@/lib/gameLogic";
import {
  DEBATE_SECONDS,
  dedupeNames,
  MAX_PLAYERS,
  MIN_PLAYERS,
  parseVoteMessage,
  tallyVotes,
  type OnlinePhase,
  type OnlineState,
  type Verdict,
  type VoteMessage,
} from "@/lib/impostor/online";
import { loadStoredName, storeName } from "@/lib/net/clientId";
import { sanitizeName } from "@/lib/net/sanitize";
import { useHostRoom } from "@/lib/net/useHostRoom";
import { useWakeLock } from "@/lib/useWakeLock";

const GAME = "impostor";
// Los clientId remotos tienen 32 caracteres hex, así que "host" nunca choca con ellos.
const HOST_ID = "host";

type Round = {
  seats: { id: string; name: string }[];
  roles: Map<string, { isImpostor: boolean; word: string | null }>;
  secretWord: string;
  category: string;
  impostorSeats: Set<number>;
  clock: DebateClock;
  votes: Map<string, number>; // votante → asiento votado
  verdict: Verdict | null;
};

/** Reloj del debate: corriendo hasta `endsAt`, o pausado con `remainingMs` restantes. */
type DebateClock = { running: boolean; endsAt: number; remainingMs: number };

const DEBATE_MS = DEBATE_SECONDS * 1000;
const freshClock = (): DebateClock => ({ running: true, endsAt: Date.now() + DEBATE_MS, remainingMs: DEBATE_MS });
const remainingMs = (c: DebateClock) => (c.running ? Math.max(0, c.endsAt - Date.now()) : c.remainingMs);

export default function ImpostorHostPage() {
  const [phase, setPhase] = useState<OnlinePhase>("lobby");
  const [hostName, setHostName] = useState("");
  const [impostorCount, setImpostorCount] = useState(1);
  const [, setVersion] = useState(0);

  // Estado autoritativo en refs (las callbacks de red lo leen sin depender del render).
  const phaseRef = useRef<OnlinePhase>("lobby");
  const roundRef = useRef<Round | null>(null);
  const hostNameRef = useRef("");
  const namesRef = useRef(new Map<string, string>()); // jugadores remotos en orden de llegada
  const connectedRef = useRef(new Set<string>());
  const sendRef = useRef<(id: string, msg: unknown) => void>(() => {});

  useEffect(() => {
    const stored = sanitizeName(loadStoredName(GAME));
    hostNameRef.current = stored;
    setHostName(stored);
  }, []);

  const lobbyNames = useCallback(
    () => [hostNameRef.current || "Anfitrión", ...namesRef.current.values()],
    []
  );

  /** Estado personal de un jugador: solo incluye SU rol. */
  const buildState = useCallback(
    (id: string): OnlineState => {
      const round = roundRef.current;
      const seat = round ? round.seats.findIndex((s) => s.id === id) : -1;
      const current = phaseRef.current;
      if (!round || current === "lobby" || seat < 0) {
        return { type: "state", phase: "lobby", players: lobbyNames() };
      }
      const role = round.roles.get(id) ?? { isImpostor: false, word: null };
      const base = { players: round.seats.map((s) => s.name), seat, isImpostor: role.isImpostor, word: role.word };
      if (current === "playing") {
        const secondsLeft = Math.min(DEBATE_SECONDS, Math.ceil(remainingMs(round.clock) / 1000));
        return { type: "state", phase: "playing", ...base, secondsLeft, paused: !round.clock.running };
      }
      if (current === "voting") {
        const voters = round.seats.filter((s) => s.id === HOST_ID || connectedRef.current.has(s.id) || round.votes.has(s.id));
        return {
          type: "state",
          phase: "voting",
          ...base,
          myVote: round.votes.get(id) ?? null,
          votedCount: round.votes.size,
          voterCount: voters.length,
        };
      }
      const verdict = round.verdict ?? tallyVotes([], round.seats.length, round.impostorSeats);
      return {
        type: "state",
        phase: "result",
        ...base,
        votes: verdict.votes,
        mostVoted: verdict.mostVoted,
        caught: verdict.caught,
        impostors: [...round.impostorSeats],
        secretWord: round.secretWord,
        category: round.category,
      };
    },
    [lobbyNames]
  );

  /** Envía a cada teléfono su estado y refresca la vista del anfitrión. */
  const pushAll = useCallback(() => {
    for (const id of connectedRef.current) sendRef.current(id, buildState(id));
    setVersion((v) => v + 1);
  }, [buildState]);

  const goTo = useCallback(
    (next: OnlinePhase) => {
      phaseRef.current = next;
      setPhase(next);
      pushAll();
    },
    [pushAll]
  );

  const finishVoting = useCallback(() => {
    const round = roundRef.current;
    if (!round || phaseRef.current !== "voting") return;
    round.verdict = tallyVotes(round.votes.values(), round.seats.length, round.impostorSeats);
    goTo("result");
  }, [goTo]);

  /** Cierra sola la votación cuando ya votaron todos los conectados. */
  const checkAllVoted = useCallback(() => {
    const round = roundRef.current;
    if (!round || phaseRef.current !== "voting") return;
    const pending = round.seats.some(
      (s) => (s.id === HOST_ID || connectedRef.current.has(s.id)) && !round.votes.has(s.id)
    );
    if (pending) pushAll();
    else finishVoting();
  }, [pushAll, finishVoting]);

  const castVote = useCallback(
    (voterId: string, seat: number) => {
      const round = roundRef.current;
      if (!round || phaseRef.current !== "voting") return;
      const mySeat = round.seats.findIndex((s) => s.id === voterId);
      // Reglas: debe estar en la ronda, votar a otro asiento existente y una sola vez.
      if (mySeat < 0 || seat === mySeat || seat >= round.seats.length || round.votes.has(voterId)) return;
      round.votes.set(voterId, seat);
      checkAllVoted();
    },
    [checkAllVoted]
  );

  const room = useHostRoom<VoteMessage>({
    game: GAME,
    maxPlayers: MAX_PLAYERS - 1, // el anfitrión ocupa un lugar
    parseMessage: parseVoteMessage,
    snapshot: buildState,
    onMessage: (id, msg) => castVote(id, msg.seat),
    onJoin: (player) => {
      if (!namesRef.current.has(player.id) || phaseRef.current === "lobby") {
        namesRef.current.set(player.id, player.name);
      }
      connectedRef.current.add(player.id);
      if (phaseRef.current === "lobby") pushAll();
      else {
        sendRef.current(player.id, buildState(player.id));
        setVersion((v) => v + 1);
      }
    },
    onLeave: (player, removed) => {
      connectedRef.current.delete(player.id);
      if (removed) namesRef.current.delete(player.id);
      if (phaseRef.current === "lobby") pushAll();
      else if (phaseRef.current === "voting") checkAllVoted();
      else setVersion((v) => v + 1);
    },
  });

  const { send, setLocked, kick } = room;
  useEffect(() => {
    sendRef.current = send;
  }, [send]);

  useWakeLock(room.status === "open");

  const changeHostName = (raw: string) => {
    setHostName(raw);
    hostNameRef.current = sanitizeName(raw);
    storeName(GAME, hostNameRef.current);
    if (phaseRef.current === "lobby") pushAll();
  };

  const playerIds = [HOST_ID, ...[...namesRef.current.keys()].filter((id) => connectedRef.current.has(id))];
  const canPlay = playerIds.length >= MIN_PLAYERS && playerIds.length <= MAX_PLAYERS && hostNameRef.current.length > 0;

  const startRound = () => {
    if (!canPlay) return;
    setLocked(true); // la sala se cierra salvo reconexiones
    const count = Math.min(impostorCount, Math.max(1, playerIds.length - 2));
    // assignRoles reparte por "nombre": usamos los IDs para no depender de nombres repetidos.
    const game = assignRoles(playerIds, count);
    const names = dedupeNames(playerIds.map((id) => (id === HOST_ID ? hostNameRef.current : (namesRef.current.get(id) ?? "?"))));
    const seats = playerIds.map((id, i) => ({ id, name: names[i] }));
    const roles = new Map(game.players.map((p) => [p.name, { isImpostor: p.isImpostor, word: p.word }]));
    roundRef.current = {
      seats,
      roles,
      secretWord: game.secretWord,
      category: game.category,
      impostorSeats: new Set(seats.flatMap((s, i) => (roles.get(s.id)?.isImpostor ? [i] : []))),
      clock: freshClock(),
      votes: new Map(),
      verdict: null,
    };
    goTo("playing");
  };

  const startVoting = useCallback(() => {
    if (phaseRef.current === "playing") goTo("voting");
  }, [goTo]);

  const backToLobby = () => {
    roundRef.current = null;
    setLocked(false);
    goTo("lobby");
  };

  // Reloj: el anfitrión puede pausarlo, reanudarlo o reiniciarlo. Al llegar a 0 no pasa nada solo:
  // debaten lo que quieran y el anfitrión abre la votación con "Votar ahora".
  const toggleClock = () => {
    const round = roundRef.current;
    if (!round || phaseRef.current !== "playing") return;
    const c = round.clock;
    round.clock = c.running
      ? { running: false, endsAt: c.endsAt, remainingMs: remainingMs(c) }
      : { running: true, endsAt: Date.now() + c.remainingMs, remainingMs: c.remainingMs };
    pushAll();
  };

  const restartClock = () => {
    const round = roundRef.current;
    if (!round || phaseRef.current !== "playing") return;
    round.clock = freshClock();
    pushAll();
  };

  const joinUrl = room.roomCode ? `${window.location.origin}/impostor/join?room=${room.roomCode}` : "";
  const myState = buildState(HOST_ID);
  const round = roundRef.current;

  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-md flex-col gap-4 px-4 pb-10 pt-16">
      <h1
        className="text-center text-2xl font-black uppercase tracking-widest text-red-500 text-glow-red"
        style={{ fontFamily: "var(--font-orbitron)" }}
      >
        Impostor · Sala
      </h1>
      {room.warning && <p className="rounded-xl bg-yellow-900/30 px-4 py-2 text-center text-sm text-yellow-300">{room.warning}</p>}

      {room.status === "error" ? (
        <div className="flex flex-col items-center gap-4 pt-10 text-center">
          <p className="text-xl font-bold text-red-400">{room.error}</p>
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="btn-press rounded-2xl bg-red-600 px-8 py-4 font-black uppercase tracking-widest text-white"
          >
            Reintentar
          </button>
        </div>
      ) : room.status === "starting" || !room.roomCode ? (
        <p className="animate-pulse pt-10 text-center text-xl font-bold uppercase tracking-widest text-gray-400">Creando sala…</p>
      ) : phase === "lobby" || myState.phase === "lobby" ? (
        <OnlineLobby
          roomCode={room.roomCode}
          joinUrl={joinUrl}
          hostName={hostName}
          onHostName={changeHostName}
          players={[
            { id: HOST_ID, name: hostNameRef.current, isHost: true },
            ...room.players.filter((p) => p.connected).map((p) => ({ id: p.id, name: p.name, isHost: false })),
          ]}
          impostorCount={impostorCount}
          onImpostorCount={setImpostorCount}
          onKick={kick}
          onStart={startRound}
        />
      ) : (
        <>
          <p className="rounded-xl bg-[#0a0a20] px-4 py-2 text-center text-xs text-gray-500">
            Eres el anfitrión: mantén esta pantalla abierta. Sala <strong className="text-gray-300">{room.roomCode}</strong>
            {round && ` · ${round.seats.filter((s) => s.id === HOST_ID || connectedRef.current.has(s.id)).length}/${round.seats.length} conectados`}
          </p>
          <OnlineView
            state={myState}
            receivedAt={Date.now()}
            onVote={(seat) => castVote(HOST_ID, seat)}
            isHost
            actions={
              <div className="flex flex-col gap-2">
                {phase === "playing" && myState.phase === "playing" && (
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={toggleClock}
                      className="btn-press rounded-2xl border-2 border-[#2a2a5a] py-3 text-sm font-black uppercase tracking-widest text-gray-300"
                    >
                      {myState.paused ? "▶ Reanudar" : "⏸ Pausar reloj"}
                    </button>
                    <button
                      type="button"
                      onClick={restartClock}
                      className="btn-press rounded-2xl border-2 border-[#2a2a5a] py-3 text-sm font-black uppercase tracking-widest text-gray-300"
                    >
                      ↺ Reiniciar
                    </button>
                  </div>
                )}
                {phase === "playing" && (
                  <button
                    type="button"
                    onClick={startVoting}
                    className="btn-press rounded-2xl border-2 border-red-700/60 py-4 font-black uppercase tracking-widest text-red-300"
                  >
                    🗳️ Votar ahora
                  </button>
                )}
                {phase === "voting" && (
                  <button
                    type="button"
                    onClick={finishVoting}
                    className="btn-press rounded-2xl border-2 border-[#2a2a5a] py-4 font-black uppercase tracking-widest text-gray-300"
                  >
                    Cerrar votación
                  </button>
                )}
                {phase === "result" && (
                  <>
                    <button
                      type="button"
                      onClick={startRound}
                      disabled={!canPlay}
                      className={`btn-press rounded-2xl py-4 font-black uppercase tracking-widest ${
                        canPlay ? "bg-red-600 text-white glow-red" : "cursor-not-allowed bg-[#0a0a1a] text-gray-600"
                      }`}
                    >
                      ↺ Nueva ronda
                    </button>
                    <button
                      type="button"
                      onClick={backToLobby}
                      className="btn-press rounded-2xl border-2 border-[#2a2a5a] py-4 font-black uppercase tracking-widest text-gray-300"
                    >
                      Volver a la sala
                    </button>
                    {!canPlay && <p className="text-center text-xs text-gray-500">Se necesitan al menos {MIN_PLAYERS} jugadores conectados.</p>}
                  </>
                )}
              </div>
            }
          />
        </>
      )}
    </main>
  );
}
