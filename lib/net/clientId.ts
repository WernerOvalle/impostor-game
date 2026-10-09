// ID persistente por juego para que un teléfono pueda reconectarse a su jugador.
// Usa getRandomValues (también disponible en http de LAN, a diferencia de randomUUID).

function randomId(): string {
  const bytes = new Uint8Array(16);
  crypto.getRandomValues(bytes);
  return Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
}

export function getClientId(game: string): string {
  const key = `${game}:clientId`;
  try {
    const stored = localStorage.getItem(key);
    if (stored && /^[a-f0-9]{32}$/.test(stored)) return stored;
    const id = randomId();
    localStorage.setItem(key, id);
    return id;
  } catch {
    // localStorage bloqueado (modo privado, etc.): ID solo para esta sesión.
    return randomId();
  }
}

export function loadStoredName(game: string): string {
  try {
    return localStorage.getItem(`${game}:name`) ?? "";
  } catch {
    return "";
  }
}

export function storeName(game: string, name: string): void {
  try {
    localStorage.setItem(`${game}:name`, name);
  } catch {
    // Ignorar: el nombre simplemente no se recuerda.
  }
}
