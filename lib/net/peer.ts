import type { DataConnection, Peer as PeerType, PeerOptions } from "peerjs";

export type { DataConnection, PeerType };

// Servidor público de señalización de PeerJS. Debe coincidir con la CSP de vercel.json
// (connect-src https://0.peerjs.com wss://0.peerjs.com).
export const PEER_OPTIONS: PeerOptions = {
  host: "0.peerjs.com",
  port: 443,
  path: "/",
  secure: true,
  debug: 0,
};

/** Serialización obligatoria: el host descarta conexiones con cualquier otra. */
export const SERIALIZATION = "json";

/** Carga PeerJS bajo demanda. Llamar solo desde useEffect (requiere `window`). */
export async function loadPeerJs(): Promise<typeof PeerType> {
  const mod = await import("peerjs");
  return mod.Peer;
}

/** ID del peer anfitrión de una sala, p. ej. "snake-ABC234". */
export function roomPeerId(game: string, code: string): string {
  return `${game}-${code}`;
}
