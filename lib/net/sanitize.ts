export const MAX_NAME_LENGTH = 16;

export function isPlainObject(value: unknown): value is Record<string, unknown> {
  if (typeof value !== "object" || value === null || Array.isArray(value)) return false;
  const proto = Object.getPrototypeOf(value);
  return proto === Object.prototype || proto === null;
}

/** true si el objeto tiene exactamente esas claves (ni más ni menos). */
export function hasExactKeys(obj: Record<string, unknown>, keys: readonly string[]): boolean {
  const own = Object.keys(obj);
  return own.length === keys.length && keys.every((k) => Object.prototype.hasOwnProperty.call(obj, k));
}

/**
 * Limpia un nombre: quita caracteres de control/formato, colapsa espacios
 * y recorta a 16 caracteres (code points). Devuelve "" si no queda nada.
 * El resultado se muestra siempre como texto plano de React.
 */
export function sanitizeName(raw: unknown): string {
  if (typeof raw !== "string" || raw.length > 200) return "";
  const cleaned = raw
    .normalize("NFC")
    .replace(/[\p{Cc}\p{Cf}\p{Zl}\p{Zp}]/gu, "")
    .replace(/\s+/g, " ")
    .trim();
  return Array.from(cleaned).slice(0, MAX_NAME_LENGTH).join("").trim();
}

const CLIENT_ID = /^[A-Za-z0-9_-]{8,64}$/;

export function isValidClientId(value: unknown): value is string {
  return typeof value === "string" && CLIENT_ID.test(value);
}
