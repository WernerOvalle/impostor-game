"use client";

// Hook del mando (teléfono): se conecta a la sala del host, reintenta si se
// pierde la conexión y valida todo lo que recibe. Reutilizable por cualquier juego.

import { useCallback, useEffect, useRef, useState } from "react";
import { loadPeerJs, PEER_OPTIONS, roomPeerId, SERIALIZATION, type DataConnection, type PeerType } from "./peer";
import { HEARTBEAT_TIMEOUT_MS, parseSystemMessage, REJECT_TEXT, type WelcomeMessage } from "./protocol";

export type ControllerStatus = "idle" | "connecting" | "connected" | "reconnecting" | "rejected" | "error";

export type ControllerOptions<TOut> = {
  game: string;
  /** null = no conectar todavía. */
  join: { code: string; name: string; clientId: string } | null;
  /** Valida un mensaje del juego enviado por el host; null = descartar. */
  parseMessage: (data: unknown) => TOut | null;
  onMessage: (msg: TOut) => void;
  onWelcome?: (msg: WelcomeMessage) => void;
};

const MAX_RETRIES = 5;
const CONNECT_TIMEOUT_MS = 12000;

export function useControllerConnection<TOut>(options: ControllerOptions<TOut>) {
  const { game, join } = options;
  const code = join?.code ?? null;
  const name = join?.name ?? null;
  const clientId = join?.clientId ?? null;

  const [status, setStatus] = useState<ControllerStatus>("idle");
  const [error, setError] = useState<string | null>(null);
  // Cambiar este número fuerza una nueva conexión (reintento).
  const [attempt, setAttempt] = useState(0);

  const optsRef = useRef(options);
  useEffect(() => {
    optsRef.current = options;
  });
  const connRef = useRef<DataConnection | null>(null);
  const everConnectedRef = useRef(false);
  const retriesRef = useRef(0);
  const statusRef = useRef<ControllerStatus>("idle");

  const update = useCallback((s: ControllerStatus, err: string | null = null) => {
    statusRef.current = s;
    setStatus(s);
    setError(err);
  }, []);

  useEffect(() => {
    if (!code || !name || !clientId) return;
    let cancelled = false;
    let finished = false; // rechazo o error definitivo: no reintentar
    let peer: PeerType | null = null;
    let retryTimer: ReturnType<typeof setTimeout> | null = null;
    let watchdog: ReturnType<typeof setTimeout> | null = null;
    // Si el host deja de mandar latidos, la conexión se da por perdida.
    const feedWatchdog = () => {
      if (watchdog) clearTimeout(watchdog);
      watchdog = setTimeout(fail, HEARTBEAT_TIMEOUT_MS);
    };

    const fail = () => {
      if (cancelled || finished) return;
      finished = true;
      if (watchdog) clearTimeout(watchdog);
      connRef.current = null;
      peer?.destroy();
      if (everConnectedRef.current && retriesRef.current < MAX_RETRIES) {
        retriesRef.current += 1;
        update("reconnecting");
        const delay = Math.min(1000 * 2 ** (retriesRef.current - 1), 8000);
        retryTimer = setTimeout(() => setAttempt((a) => a + 1), delay);
      } else if (everConnectedRef.current) {
        update("error", "Conexión perdida con la pantalla.");
      } else {
        update("error", "No se pudo conectar con la sala.");
      }
    };

    const run = async () => {
      if (statusRef.current !== "reconnecting") update("connecting");
      const Peer = await loadPeerJs();
      if (cancelled) return;
      const current = new Peer(PEER_OPTIONS);
      peer = current;
      const timeout = setTimeout(fail, CONNECT_TIMEOUT_MS);

      current.on("open", () => {
        if (cancelled) return;
        const conn = current.connect(roomPeerId(game, code), {
          metadata: { name, clientId },
          serialization: SERIALIZATION,
          reliable: true,
        });
        connRef.current = conn;

        conn.on("open", () => {
          clearTimeout(timeout);
          if (cancelled) return;
          everConnectedRef.current = true;
          retriesRef.current = 0;
          update("connected");
          feedWatchdog();
        });
        conn.on("data", (data) => {
          if (cancelled || finished) return;
          feedWatchdog();
          const sys = parseSystemMessage(data);
          if (sys?.type === "ping") return;
          if (sys?.type === "reject") {
            finished = true;
            if (watchdog) clearTimeout(watchdog);
            update("rejected", REJECT_TEXT[sys.reason]);
            return;
          }
          if (sys?.type === "welcome") {
            optsRef.current.onWelcome?.(sys);
            return;
          }
          const msg = optsRef.current.parseMessage(data);
          if (msg !== null) optsRef.current.onMessage(msg);
        });
        conn.on("close", fail);
        conn.on("error", fail);
      });

      current.on("error", (err) => {
        if (cancelled || finished) return;
        clearTimeout(timeout);
        if (err.type === "peer-unavailable" && !everConnectedRef.current) {
          finished = true;
          update("error", "Sala no encontrada. Revisa el código.");
          return;
        }
        if (err.type === "browser-incompatible") {
          finished = true;
          update("error", "Este navegador no soporta WebRTC.");
          return;
        }
        fail();
      });
    };

    void run().catch(fail);

    return () => {
      cancelled = true;
      if (retryTimer) clearTimeout(retryTimer);
      if (watchdog) clearTimeout(watchdog);
      connRef.current?.close();
      connRef.current = null;
      peer?.destroy();
    };
  }, [game, code, name, clientId, attempt, update]);

  // Al volver del bloqueo de pantalla, reintentar si la conexión se perdió.
  useEffect(() => {
    const onVisible = () => {
      if (document.visibilityState === "visible" && statusRef.current === "error" && everConnectedRef.current) {
        retriesRef.current = 0;
        update("reconnecting");
        setAttempt((a) => a + 1);
      }
    };
    document.addEventListener("visibilitychange", onVisible);
    return () => document.removeEventListener("visibilitychange", onVisible);
  }, [update]);

  const send = useCallback((msg: unknown) => {
    const conn = connRef.current;
    try {
      if (conn?.open) void conn.send(msg);
    } catch {
      // Ignorar: el cierre se gestiona en los eventos de la conexión.
    }
  }, []);

  const retry = useCallback(() => {
    retriesRef.current = 0;
    everConnectedRef.current = false;
    update("connecting");
    setAttempt((a) => a + 1);
  }, [update]);

  return { status, error, send, retry };
}
