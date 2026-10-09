// Códigos de sala: 6 caracteres sin símbolos ambiguos (sin 0/O, 1/I/L).
const ALPHABET = "ABCDEFGHJKMNPQRSTUVWXYZ23456789"; // 31 símbolos
export const ROOM_CODE_LENGTH = 6;
// Mayor múltiplo de 31 que cabe en un byte: los bytes >= LIMIT se descartan
// para que todos los símbolos tengan la misma probabilidad (sin sesgo de módulo).
const LIMIT = 256 - (256 % ALPHABET.length);

const VALID_CODE = new RegExp(`^[${ALPHABET}]{${ROOM_CODE_LENGTH}}$`);

export function generateRoomCode(): string {
  let code = "";
  const bytes = new Uint8Array(16);
  while (code.length < ROOM_CODE_LENGTH) {
    crypto.getRandomValues(bytes);
    for (const b of bytes) {
      if (b < LIMIT && code.length < ROOM_CODE_LENGTH) {
        code += ALPHABET[b % ALPHABET.length];
      }
    }
  }
  return code;
}

/** Pasa a mayúsculas y quita todo lo que no pertenezca al alfabeto. */
export function normalizeRoomCode(input: string): string {
  return input
    .toUpperCase()
    .split("")
    .filter((c) => ALPHABET.includes(c))
    .join("")
    .slice(0, ROOM_CODE_LENGTH);
}

export function isValidRoomCode(code: unknown): code is string {
  return typeof code === "string" && VALID_CODE.test(code);
}
