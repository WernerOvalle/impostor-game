type Chime = "focusDone" | "start" | "cue" | "end" | "breakDone" | "reward";

const NOTES: Record<Chime, number[]> = {
  focusDone: [523, 659, 784, 1047],
  start: [660, 880],
  cue: [740],
  end: [880, 660, 880],
  breakDone: [784, 659, 523],
  reward: [988, 1319],
};

let ctx: AudioContext | null = null;

/** Debe llamarse desde un clic para que el navegador permita el audio. */
export function unlockAudio() {
  try {
    ctx ??= new AudioContext();
    if (ctx.state === "suspended") void ctx.resume().catch(() => {});
  } catch {
    ctx = null;
  }
}

export function playChime(kind: Chime) {
  if (!ctx || ctx.state !== "running") return;
  const t0 = ctx.currentTime;
  NOTES[kind].forEach((freq, i) => {
    if (!ctx) return;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    const at = t0 + i * 0.16;
    osc.type = "sine";
    osc.frequency.value = freq;
    gain.gain.setValueAtTime(0.0001, at);
    gain.gain.exponentialRampToValueAtTime(0.25, at + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, at + 0.3);
    osc.connect(gain).connect(ctx.destination);
    osc.start(at);
    osc.stop(at + 0.32);
  });
}

export function buzz(pattern: number | number[]) {
  try {
    if (navigator.userActivation && !navigator.userActivation.hasBeenActive) return;
    navigator.vibrate?.(pattern);
  } catch {
    // Sin vibración en este equipo.
  }
}

export function speak(text: string) {
  if (!text || !("speechSynthesis" in window)) return;
  try {
    const u = new SpeechSynthesisUtterance(text);
    const voices = window.speechSynthesis.getVoices();
    const voice = voices.find((v) => v.lang.toLowerCase().startsWith("es"));
    if (voice) u.voice = voice;
    u.lang = voice?.lang ?? "es-ES";
    window.speechSynthesis.cancel();
    window.speechSynthesis.speak(u);
  } catch {
    // Sin voz: quedan las señales sonoras.
  }
}

export function stopSpeaking() {
  if (typeof window !== "undefined" && "speechSynthesis" in window) window.speechSynthesis.cancel();
}
