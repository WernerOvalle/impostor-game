import { runToolLoop } from "./tools";
import { fitsLevel, suggestLevel, type RoundResult } from "@/lib/mimica/adaptive";
import { mimicaTools } from "@/lib/mimica/gameTools";
import { cleanPrompt } from "@/lib/mimica/promptText";
import { pickExercise } from "@/lib/pomodoro/missionTools";

export type EvalCase = { name: string; run: () => boolean | Promise<boolean> };

const miss: RoundResult = { reto: "Un mago", nivel: "media", aciertos: 0, posibles: 3, saltado: false };
const hit: RoundResult = { reto: "Bailar", nivel: "media", aciertos: 3, posibles: 3, saltado: false };

/** Pruebas fijas. No necesitan el modelo: revisan las reglas que rodean a la IA. */
export const EVAL_CASES: EvalCase[] = [
  {
    name: "Si nadie adivina, el siguiente reto baja de nivel",
    run: () => suggestLevel([miss]) === "fácil",
  },
  {
    name: "Si casi todos adivinan, el siguiente reto sube de nivel",
    run: () => suggestLevel([hit]) === "difícil",
  },
  {
    name: "Un reto fácil no pasa de dos palabras",
    run: () => fitsLevel("Un gato", "fácil") && !fitsLevel("Un gato persiguiendo una pelota", "fácil"),
  },
  {
    name: "Un reto difícil pide al menos tres palabras",
    run: () => fitsLevel("Un chef quemando la cena", "difícil") && !fitsLevel("Cocinar", "difícil"),
  },
  {
    name: "La respuesta del modelo se limpia y se rechaza si trae explicación",
    run: () => cleanPrompt('{"reto":"Un payaso"}') === "Un payaso" && cleanPrompt("Un payaso. Porque es fácil.") === null,
  },
  {
    name: "Una herramienta desconocida no rompe el juego",
    run: async () => {
      const replies = ['{"tool":"no_existe"}', '{"reto":"Un gato"}'];
      const result = await runToolLoop(async () => replies.shift() ?? "{}", "empieza", mimicaTools([], 4));
      return result.answer?.reto === "Un gato" && typeof (result.calls[0]?.result as { error?: string })?.error === "string";
    },
  },
  {
    name: "El modelo puede pedir el nivel sugerido y usarlo",
    run: async () => {
      const replies = ['{"tool":"nivel_sugerido"}', '{"reto":"Un gato"}'];
      const result = await runToolLoop(async () => replies.shift() ?? "{}", "empieza", mimicaTools([miss], 4));
      const level = (result.calls[0]?.result as { nivel?: string })?.nivel;
      return level === "fácil" && result.answer?.reto === "Un gato";
    },
  },
  {
    name: "Pomodoro evita un ejercicio que se saltó varias veces",
    run: () => {
      const log = [
        { id: "ventana", done: false },
        { id: "ventana", done: false },
        { id: "ventana", done: false },
        { id: "parpadeo", done: true },
        { id: "parpadeo", done: true },
      ];
      let ventana = 0;
      let parpadeo = 0;
      for (let i = 0; i < 200; i++) {
        const id = pickExercise(log, ["horizonte"], () => (i + 0.5) / 200);
        if (id === "ventana") ventana++;
        if (id === "parpadeo") parpadeo++;
      }
      return parpadeo > ventana;
    },
  },
];

export async function runEvals(): Promise<{ name: string; ok: boolean }[]> {
  const out = [];
  for (const c of EVAL_CASES) {
    let ok = false;
    try {
      ok = await c.run();
    } catch {
      ok = false;
    }
    out.push({ name: c.name, ok });
  }
  return out;
}
