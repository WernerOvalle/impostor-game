"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import BackToMenu from "@/components/BackToMenu";
import { checkChromeAi, createChromeAiSession, type AiStatus } from "@/lib/mimica/chromeAi";
import { drawPrompt, type PromptSource } from "@/lib/mimica/nextPrompt";
import { loadUsedPrompts } from "@/lib/mimica/usedPrompts";
import type { Level, RoundResult } from "@/lib/mimica/adaptive";

type Player = { name: string; score: number };
type Phase = "setup" | "handoff" | "acting" | "scoring" | "results";

const MIN_PLAYERS = 2;
const MAX_PLAYERS = 12;
const MAX_NAME = 20;

const COLORS = [
  "bg-amber-500",
  "bg-orange-500",
  "bg-yellow-500",
  "bg-rose-500",
  "bg-lime-500",
  "bg-cyan-500",
  "bg-violet-500",
  "bg-pink-500",
];

function aiLabel(status: AiStatus, source: PromptSource | null): string {
  if (source === "chrome") return "Este reto lo inventó la IA de Chrome, en este equipo y sin clave.";
  if (status === "ready") return "La IA de Chrome está lista. Si no puede inventar un reto, entra el generador del navegador.";
  if (status === "downloadable" || status === "downloading") {
    return "Chrome puede descargar su IA en este equipo. Mientras tanto, los retos salen del generador del navegador.";
  }
  if (status === "checking") return "Revisando si este navegador trae la IA de Chrome…";
  return "En este equipo no está la IA de Chrome. Los retos se generan aquí mismo, en el navegador, sin clave y sin internet.";
}

export default function MimicaPage() {
  const [phase, setPhase] = useState<Phase>("setup");
  const [nameInput, setNameInput] = useState("");
  const [players, setPlayers] = useState<Player[]>([]);
  const [error, setError] = useState("");
  const [turn, setTurn] = useState(0);
  const [round, setRound] = useState(1);
  const [prompt, setPrompt] = useState("");
  const [source, setSource] = useState<PromptSource | null>(null);
  const [nivel, setNivel] = useState<Level>("media");
  const [tools, setTools] = useState<string[]>([]);
  const [guessed, setGuessed] = useState<string[]>([]);
  const [aiStatus, setAiStatus] = useState<AiStatus>("checking");
  const [download, setDownload] = useState<number | null>(null);
  const [busy, setBusy] = useState(false);

  const usedRef = useRef<Set<string>>(new Set());
  const historyRef = useRef<RoundResult[]>([]);
  const sessionRef = useRef<LanguageModelSession | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    usedRef.current = loadUsedPrompts();
    void checkChromeAi().then(setAiStatus);
    return () => {
      sessionRef.current?.destroy();
      sessionRef.current = null;
    };
  }, []);

  const actor = players[turn] ?? null;
  const ranking = useMemo(
    () => [...players].sort((a, b) => b.score - a.score || a.name.localeCompare(b.name, "es")),
    [players]
  );

  const addPlayer = () => {
    const name = nameInput.trim().slice(0, MAX_NAME);
    if (!name) return;
    if (players.some((p) => p.name.toLowerCase() === name.toLowerCase())) {
      setError("Ese nombre ya está en la lista.");
      return;
    }
    if (players.length >= MAX_PLAYERS) {
      setError(`Máximo ${MAX_PLAYERS} jugadores.`);
      return;
    }
    setPlayers((prev) => [...prev, { name, score: 0 }]);
    setNameInput("");
    setError("");
    inputRef.current?.focus();
  };

  const prepareAi = async () => {
    if (sessionRef.current) return;
    const status = await checkChromeAi();
    setAiStatus(status);
    if (status === "unavailable") return;
    setDownload(status === "ready" ? null : 0);
    const session = await createChromeAiSession((ratio) => setDownload(ratio));
    setDownload(null);
    if (session) {
      sessionRef.current = session;
      setAiStatus("ready");
    } else {
      setAiStatus(await checkChromeAi());
    }
  };

  const dealPrompt = useCallback(async () => {
    setBusy(true);
    try {
      const drawn = await drawPrompt(usedRef.current, sessionRef.current, historyRef.current, players.length);
      setPrompt(drawn.text);
      setSource(drawn.source);
      setNivel(drawn.nivel);
      setTools(drawn.tools);
    } finally {
      setBusy(false);
    }
  }, [players.length]);

  const startGame = async () => {
    if (players.length < MIN_PLAYERS) {
      setError(`Agrega al menos ${MIN_PLAYERS} jugadores.`);
      return;
    }
    setBusy(true);
    setError("");
    try {
      await prepareAi();
      setPlayers((prev) => prev.map((p) => ({ ...p, score: 0 })));
      setTurn(0);
      setRound(1);
      setGuessed([]);
      historyRef.current = [];
      await dealPrompt();
      setPhase("handoff");
    } finally {
      setBusy(false);
    }
  };

  const skipPrompt = async () => {
    if (busy) return;
    historyRef.current = [
      ...historyRef.current,
      { reto: prompt, nivel, aciertos: 0, posibles: Math.max(1, players.length - 1), saltado: true },
    ];
    await dealPrompt();
  };

  const openScoring = () => {
    setGuessed([]);
    setPhase("scoring");
  };

  const toggleGuess = (name: string) => {
    setGuessed((prev) => (prev.includes(name) ? prev.filter((n) => n !== name) : [...prev, name]));
  };

  const confirmScore = async () => {
    if (!actor || busy) return;
    const hits = guessed.length;
    historyRef.current = [
      ...historyRef.current,
      { reto: prompt, nivel, aciertos: hits, posibles: Math.max(1, players.length - 1), saltado: false },
    ];
    setPlayers((prev) =>
      prev.map((p) => {
        if (p.name === actor.name) return { ...p, score: p.score + (hits > 0 ? 1 : 0) };
        if (guessed.includes(p.name)) return { ...p, score: p.score + 1 };
        return p;
      })
    );
    const nextTurn = (turn + 1) % players.length;
    setTurn(nextTurn);
    if (nextTurn === 0) setRound((r) => r + 1);
    setGuessed([]);
    await dealPrompt();
    setPhase("handoff");
  };

  const finish = () => setPhase("results");

  const playAgain = () => {
    setPlayers((prev) => prev.map((p) => ({ ...p, score: 0 })));
    setTurn(0);
    setRound(1);
    setPrompt("");
    setGuessed([]);
    historyRef.current = [];
    setPhase("setup");
  };

  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-3xl flex-col px-4 py-6">
      <div className="mb-6 flex items-center justify-between gap-3">
        <BackToMenu />
        <p className="text-xs font-bold uppercase tracking-widest text-amber-300">Mímicas</p>
      </div>

      {phase === "setup" && (
        <section className="glass-panel flex flex-1 flex-col gap-6 rounded-3xl p-6 animate-slide-up">
          <div className="text-center">
            <div className="mb-3 text-6xl" aria-hidden>
              🎭
            </div>
            <h1
              className="text-4xl font-black uppercase tracking-widest text-amber-300"
              style={{ fontFamily: "var(--font-orbitron)" }}
            >
              Mímicas
            </h1>
            <p className="mt-3 text-sm text-gray-400">Agrega a quienes van a jugar. Cada quien actúa por turnos.</p>
          </div>

          <p className="rounded-2xl border border-amber-500/20 bg-amber-500/10 px-4 py-3 text-sm text-amber-100">
            {aiLabel(aiStatus, null)}
          </p>

          <div className="flex gap-2">
            <input
              ref={inputRef}
              value={nameInput}
              onChange={(e) => {
                setNameInput(e.target.value);
                setError("");
              }}
              onKeyDown={(e) => e.key === "Enter" && addPlayer()}
              placeholder="Nombre del jugador"
              maxLength={MAX_NAME}
              autoComplete="off"
              className="min-w-0 flex-1 rounded-2xl border border-[#2a2a5a] bg-[#050510] px-4 py-3 text-white outline-none focus:border-amber-400"
            />
            <button
              type="button"
              onClick={addPlayer}
              className="btn-press w-14 rounded-2xl bg-amber-500 text-2xl font-black text-[#1a1200]"
              aria-label="Agregar jugador"
            >
              +
            </button>
          </div>
          {error && <p className="text-sm text-red-400">{error}</p>}

          <ul className="flex flex-col gap-2">
            {players.map((player, i) => (
              <li key={player.name} className="flex items-center gap-3 rounded-2xl border border-[#202040] bg-[#0a0a20] px-4 py-3">
                <span className={`flex h-9 w-9 items-center justify-center rounded-full text-sm font-black text-white ${COLORS[i % COLORS.length]}`}>
                  {player.name[0]?.toUpperCase()}
                </span>
                <span className="flex-1 truncate font-bold">{player.name}</span>
                <button
                  type="button"
                  onClick={() => setPlayers((prev) => prev.filter((p) => p.name !== player.name))}
                  className="btn-press rounded-lg px-2 text-xl text-gray-500 hover:text-red-400"
                  aria-label={`Quitar a ${player.name}`}
                >
                  ×
                </button>
              </li>
            ))}
          </ul>

          <p className="text-sm text-gray-500">
            Quien actúa gana 1 punto si alguien atina. Cada persona que adivina también gana 1 punto. Si el reto está muy difícil, se puede pedir otro.
          </p>

          <a href="/pruebas-ia" className="text-center text-xs font-bold uppercase tracking-widest text-gray-500 hover:text-white">
            Ver pruebas de la IA
          </a>
          <button
            type="button"
            onClick={() => void startGame()}
            disabled={players.length < MIN_PLAYERS || busy}
            className={`btn-press mt-auto rounded-2xl py-4 text-lg font-black uppercase tracking-widest ${
              players.length >= MIN_PLAYERS && !busy
                ? "bg-amber-500 text-[#1a1200]"
                : "cursor-not-allowed border border-[#1e1e40] bg-[#0a0a1a] text-gray-600"
            }`}
            style={{ fontFamily: "var(--font-orbitron)" }}
          >
            {busy ? "Preparando…" : players.length < MIN_PLAYERS ? `Faltan ${MIN_PLAYERS - players.length}` : "Empezar"}
          </button>
          {download !== null && (
            <p className="text-center text-sm text-amber-200">Descargando la IA de Chrome… {Math.round(download * 100)}%</p>
          )}
        </section>
      )}

      {phase !== "setup" && phase !== "results" && actor && (
        <section className="flex flex-1 flex-col gap-4 animate-slide-up">
          <div className="flex items-center justify-between text-sm text-gray-400">
            <span>Ronda {round}</span>
            <span>Turno de {actor.name}</span>
          </div>

          <Scoreboard players={players} active={actor.name} />

          {phase === "handoff" && (
            <div className="glass-panel flex flex-1 flex-col items-center justify-center gap-6 rounded-3xl p-8 text-center">
              <p className="text-sm font-bold uppercase tracking-widest text-gray-400">Pásale la pantalla a</p>
              <h2 className="text-4xl font-black text-amber-300" style={{ fontFamily: "var(--font-orbitron)" }}>
                {actor.name}
              </h2>
              <p className="max-w-sm text-gray-300">Solo esa persona debe ver el reto. Los demás miran para otro lado.</p>
              <button
                type="button"
                onClick={() => setPhase("acting")}
                className="btn-press rounded-2xl bg-amber-500 px-8 py-4 text-lg font-black uppercase tracking-widest text-[#1a1200]"
              >
                Ya la tengo
              </button>
            </div>
          )}

          {phase === "acting" && (
            <div className="glass-panel flex flex-1 flex-col items-center justify-center gap-6 rounded-3xl p-8 text-center">
              <p className="text-sm font-bold uppercase tracking-widest text-gray-400">Haz la mímica de</p>
              <h2 className="text-4xl font-black leading-tight text-white sm:text-5xl">{busy ? "…" : prompt}</h2>
              <p className="text-sm font-bold uppercase tracking-widest text-amber-200">Nivel {nivel}</p>
              <p className="text-sm text-gray-400">{aiLabel(aiStatus, source)}</p>
              {tools.length > 0 && (
                <p className="text-xs text-gray-500">La IA consultó: {tools.join(", ")}.</p>
              )}
              <div className="grid w-full grid-cols-1 gap-3 sm:grid-cols-2">
                <button
                  type="button"
                  onClick={() => void skipPrompt()}
                  disabled={busy}
                  className="btn-press rounded-2xl border-2 border-[#2a2a5a] py-4 text-base font-black uppercase tracking-widest text-gray-200"
                >
                  Muy difícil, otra
                </button>
                <button
                  type="button"
                  onClick={openScoring}
                  disabled={busy}
                  className="btn-press rounded-2xl bg-amber-500 py-4 text-base font-black uppercase tracking-widest text-[#1a1200]"
                >
                  Ya actué
                </button>
              </div>
            </div>
          )}

          {phase === "scoring" && (
            <div className="glass-panel flex flex-1 flex-col gap-5 rounded-3xl p-6">
              <div className="text-center">
                <p className="text-sm font-bold uppercase tracking-widest text-gray-400">El reto era</p>
                <h2 className="mt-2 text-3xl font-black text-white">{prompt}</h2>
                <p className="mt-3 text-gray-300">Marca quién atinó.</p>
              </div>
              <ul className="flex flex-col gap-2">
                {players
                  .filter((p) => p.name !== actor.name)
                  .map((player) => {
                    const on = guessed.includes(player.name);
                    return (
                      <li key={player.name}>
                        <button
                          type="button"
                          onClick={() => toggleGuess(player.name)}
                          className={`btn-press flex w-full items-center justify-between rounded-2xl border px-4 py-3 text-left font-bold ${
                            on ? "border-amber-400 bg-amber-500/20 text-amber-100" : "border-[#202040] bg-[#0a0a20] text-white"
                          }`}
                        >
                          <span>{player.name}</span>
                          <span>{on ? "Atinó" : "No atinó"}</span>
                        </button>
                      </li>
                    );
                  })}
              </ul>
              <button
                type="button"
                onClick={() => void confirmScore()}
                disabled={busy}
                className="btn-press mt-auto rounded-2xl bg-amber-500 py-4 text-lg font-black uppercase tracking-widest text-[#1a1200]"
              >
                {guessed.length === 0 ? "Nadie atinó" : "Guardar puntos"}
              </button>
            </div>
          )}

          <button type="button" onClick={finish} className="text-sm font-bold uppercase tracking-widest text-gray-500 hover:text-white">
            Terminar partida
          </button>
        </section>
      )}

      {phase === "results" && (
        <section className="glass-panel flex flex-1 flex-col gap-6 rounded-3xl p-6 animate-slide-up">
          <h2 className="text-center text-3xl font-black uppercase tracking-widest text-amber-300" style={{ fontFamily: "var(--font-orbitron)" }}>
            Resultados
          </h2>
          <ol className="flex flex-col gap-2">
            {ranking.map((player, i) => (
              <li key={player.name} className="flex items-center gap-3 rounded-2xl border border-[#202040] bg-[#0a0a20] px-4 py-3">
                <span className="w-8 text-center font-black text-gray-400">{i + 1}</span>
                <span className="flex-1 truncate text-lg font-bold">{player.name}</span>
                <span className="font-black text-amber-300">{player.score} pts</span>
              </li>
            ))}
          </ol>
          <button
            type="button"
            onClick={playAgain}
            className="btn-press rounded-2xl bg-amber-500 py-4 text-lg font-black uppercase tracking-widest text-[#1a1200]"
          >
            Jugar otra vez
          </button>
        </section>
      )}
    </main>
  );
}

function Scoreboard({ players, active }: { players: Player[]; active: string }) {
  return (
    <ul className="flex gap-2 overflow-x-auto pb-1">
      {players.map((player) => (
        <li
          key={player.name}
          className={`shrink-0 rounded-2xl border px-3 py-2 text-sm ${
            player.name === active ? "border-amber-400 bg-amber-500/15 text-amber-100" : "border-[#202040] bg-[#0a0a20] text-gray-300"
          }`}
        >
          <span className="font-bold">{player.name}</span>
          <span className="ml-2 font-black text-amber-300">{player.score}</span>
        </li>
      ))}
    </ul>
  );
}
