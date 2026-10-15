"use client";

// Hook del anfitrión (pantalla): crea la sala en PeerJS, acepta mandos,
// valida y limita sus mensajes. Reutilizable por cualquier juego.

import { useCallback, useEffect, useRef, useState } from "react";
import { loadPeerJs, PEER_OPTIONS, roomPeerId, SERIALIZATION, type DataConnection, type PeerType } from "./peer";
import { HEARTBEAT_INTERVAL_MS, parseJoinMetadata, type RejectReason, type SystemMessage } from "./protocol";
import { RateLimiter } from "./rateLimit";
import { generateRoomCode } from "./roomCode";

export type RoomPlayer = { id: string; name: string; connected: boolean };

export type HostRoomStatus = "starting" | "open" | "error";

type InternalPlayer = RoomPlayer & { conn: DataConnection | null; limiter: RateLimiter };

export type HostRoomOptions<TIn> = {
  /** Prefijo del peer, p. ej. "snake" → "snake-ABC234". */
  game: string;
  maxPlayers: number;
  /** Valida un mensaje del mando; devuelve null para descartarlo. */
  parseMessage: (data: unknown) => TIn | null;
  onMessage: (playerId: string, msg: TIn) => void;
  /** Un jugador entró (reconnect = true si ya existía en la sala). */
  onJoin?: (player: RoomPlayer, reconnect: boolean) => void;
  /** Un jugador se fue: removed = true si salió de la sala, false si solo se desconectó. */
  onLeave?: (player: RoomPlayer, removed: boolean) => void;
  /**
   * Estado completo y actual de un jugador. Si se define, se reenvía con cada latido: si un
   * mensaje se pierde (pasa a veces con los primeros, justo al abrir el canal), el teléfono
   * se corrige solo en ≤2 s.
   */
  snapshot?: (playerId: string) => unknown;
};

const MAX_ID_ATTEMPTS = 3;
const OPEN_TIMEOUT_MS = 15000;
// El rechazo se reenvía varias veces antes de cerrar: el primer mensaje al abrir el canal puede perderse.
const REJECT_RESEND_MS = [0, 500, 1500];
const REJECT_CLOSE_DELAY_MS = 2500;

export function useHostRoom<TIn>(options: HostRoomOptions<TIn>) {
  const { game, maxPlayers } = options;
  const [status, setStatus] = useState<HostRoomStatus>("starting");
  const [error, setError] = useState<string | null>(null);
  const [warning, setWarning] = useState<string | null>(null);
  const [roomCode, setRoomCode] = useState<string | null>(null);
  const [players, setPlayers] = useState<RoomPlayer[]>([]);

  // Las callbacks viven en una ref para no reiniciar la conexión en cada render.
  const optsRef = useRef(options);
  useEffect(() => {
    optsRef.current = options;
  });

  const playersRef = useRef(new Map<string, InternalPlayer>());
  const pendingRef = useRef(new Set<DataConnection>());
  const bannedRef = useRef(new Set<string>());
  const lockedRef = useRef(false);

  const publish = useCallback(() => {
    setPlayers(Array.from(playersRef.current.values(), ({ id, name, connected }) => ({ id, name, connected })));
  }, []);

  const sendTo = (conn: DataConnection, msg: unknown) => {
    try {
      if (conn.open) void conn.send(msg);
    } catch {
      // Canal cerrado: el evento "close" se encargará.
    }
  };

  const reject = (conn: DataConnection, reason: RejectReason) => {
    const msg: SystemMessage = { type: "reject", reason };
    for (const delay of REJECT_RESEND_MS) setTimeout(() => sendTo(conn, msg), delay);
    setTimeout(() => conn.close(), REJECT_CLOSE_DELAY_MS);
  };

  useEffect(() => {
    let cancelled = false;
    let peer: PeerType | null = null;
    let opened = false;
    let attempts = 0;
    let reconnectTimer: ReturnType<typeof setTimeout> | null = null;
    const playersMap = playersRef.current;
    const pending = pendingRef.current;

    const handleConnection = (conn: DataConnection) => {
      // Solo aceptamos JSON: así cada mensaje llega ya como objeto y se valida su forma.
      const tooMany = pending.size + playersMap.size >= maxPlayers * 2;
      if (conn.serialization !== SERIALIZATION || tooMany) {
        conn.close();
        return;
      }
      pending.add(conn);
      const openTimer = setTimeout(() => {
        if (pending.has(conn)) {
          pending.delete(conn);
          conn.close();
        }
      }, OPEN_TIMEOUT_MS);

      conn.on("open", () => {
        clearTimeout(openTimer);
        pending.delete(conn);
        if (cancelled) return;

        const meta = parseJoinMetadata(conn.metadata);
        if (!meta) return reject(conn, "invalid");
        if (bannedRef.current.has(meta.clientId)) return reject(conn, "kicked");

        let player = playersMap.get(meta.clientId);
        const reconnect = !!player;
        if (player) {
          // Reconexión del mismo teléfono: reemplaza la conexión anterior.
          const old = player.conn;
          player.conn = conn;
          player.connected = true;
          if (!lockedRef.current) player.name = meta.name;
          if (old && old !== conn) old.close();
        } else {
          if (lockedRef.current) return reject(conn, "started");
          const connectedCount = Array.from(playersMap.values()).filter((p) => p.connected).length;
          if (connectedCount >= maxPlayers) return reject(conn, "full");
          player = { id: meta.clientId, name: meta.name, connected: true, conn, limiter: new RateLimiter() };
          playersMap.set(player.id, player);
        }

        const p = player;
        conn.on("data", (data) => {
          if (p.conn !== conn) return; // conexión vieja
          if (!p.limiter.allow()) return; // más de 20 mensajes/s: se descarta
          const msg = optsRef.current.parseMessage(data);
          if (msg === null) return;
          optsRef.current.onMessage(p.id, msg);
        });

        const welcome: SystemMessage = { type: "welcome", playerId: p.id, name: p.name };
        sendTo(conn, welcome);
        publish();
        optsRef.current.onJoin?.({ id: p.id, name: p.name, connected: true }, reconnect);
      });

      const handleClose = () => {
        clearTimeout(openTimer);
        pending.delete(conn);
        if (cancelled) return;
        for (const p of playersMap.values()) {
          if (p.conn !== conn) continue;
          p.conn = null;
          p.connected = false;
          // En el lobby se libera el lugar; con la partida en curso se espera la reconexión.
          const removed = !lockedRef.current;
          if (removed) playersMap.delete(p.id);
          publish();
          optsRef.current.onLeave?.({ id: p.id, name: p.name, connected: false }, removed);
        }
      };
      conn.on("close", handleClose);
      conn.on("error", handleClose);
    };

    const start = async () => {
      const Peer = await loadPeerJs();
      if (cancelled) return;
      const code = generateRoomCode();
      const current = new Peer(roomPeerId(game, code), PEER_OPTIONS);
      peer = current;

      current.on("open", () => {
        if (cancelled) return;
        opened = true;
        setRoomCode(code);
        setStatus("open");
        setWarning(null);
      });
      current.on("connection", handleConnection);
      current.on("disconnected", () => {
        // Se cayó la señalización; las conexiones directas con los mandos siguen vivas.
        if (cancelled || current.destroyed) return;
        setWarning("Reconectando con el servidor de señalización…");
        reconnectTimer = setTimeout(() => {
          if (!cancelled && !current.destroyed) current.reconnect();
        }, 2000);
      });
      current.on("error", (err) => {
        if (cancelled) return;
        if (err.type === "unavailable-id" && !opened && attempts < MAX_ID_ATTEMPTS) {
          // Código ya en uso en el servidor público: probar con otro.
          attempts += 1;
          current.destroy();
          void start();
          return;
        }
        if (err.type === "peer-unavailable") return;
        if (opened) {
          setWarning("Conexión inestable con el servidor de señalización. Los jugadores conectados siguen jugando.");
          return;
        }
        setStatus("error");
        setError(
          err.type === "browser-incompatible"
            ? "Este navegador no soporta WebRTC."
            : "No se pudo conectar con el servidor de señalización. Revisa tu conexión a internet."
        );
      });
    };

    const ping: SystemMessage = { type: "ping" };
    // Latidos sin enlace ICE por mando. Si un teléfono se cierra de golpe, el canal puede tardar
    // 30 s o más en cerrarse solo; tras 2 latidos seguidos sin enlace se da por desconectado.
    const lostBeats = new Map<DataConnection, number>();
    const heartbeat = setInterval(() => {
      for (const p of playersMap.values()) {
        const conn = p.conn;
        if (!conn) continue;
        sendTo(conn, ping);
        const snap = optsRef.current.snapshot?.(p.id);
        if (snap !== undefined) sendTo(conn, snap);
        const ice = conn.peerConnection?.iceConnectionState;
        const lost = ice === "disconnected" || ice === "failed" || ice === "closed";
        const beats = lost ? (lostBeats.get(conn) ?? 0) + 1 : 0;
        lostBeats.set(conn, beats);
        if (beats >= 2) {
          lostBeats.delete(conn);
          conn.close(); // dispara "close" → el jugador queda desconectado
        }
      }
    }, HEARTBEAT_INTERVAL_MS);

    void start().catch(() => {
      if (!cancelled) {
        setStatus("error");
        setError("No se pudo cargar el módulo de conexión.");
      }
    });

    return () => {
      cancelled = true;
      clearInterval(heartbeat);
      if (reconnectTimer) clearTimeout(reconnectTimer);
      for (const p of playersMap.values()) p.conn?.close();
      for (const c of pending) c.close();
      playersMap.clear();
      pending.clear();
      peer?.destroy();
    };
  }, [game, maxPlayers, publish]);

  const send = useCallback((playerId: string, msg: unknown) => {
    const conn = playersRef.current.get(playerId)?.conn;
    if (conn) sendTo(conn, msg);
  }, []);

  const broadcast = useCallback((msg: unknown) => {
    for (const p of playersRef.current.values()) if (p.conn) sendTo(p.conn, msg);
  }, []);

  const kick = useCallback(
    (playerId: string) => {
      const p = playersRef.current.get(playerId);
      if (!p) return;
      bannedRef.current.add(playerId);
      playersRef.current.delete(playerId);
      if (p.conn) reject(p.conn, "kicked");
      publish();
      optsRef.current.onLeave?.({ id: p.id, name: p.name, connected: false }, true);
    },
    [publish]
  );

  /** Cerrada: solo se aceptan reconexiones de jugadores existentes. Al reabrir se purgan los desconectados. */
  const setLocked = useCallback(
    (locked: boolean) => {
      lockedRef.current = locked;
      if (locked) return;
      for (const p of Array.from(playersRef.current.values())) {
        if (p.connected) continue;
        playersRef.current.delete(p.id);
        optsRef.current.onLeave?.({ id: p.id, name: p.name, connected: false }, true);
      }
      publish();
    },
    [publish]
  );

  return { status, error, warning, roomCode, players, send, broadcast, kick, setLocked };
}
