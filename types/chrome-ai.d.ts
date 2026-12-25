// Tipos mínimos de la Prompt API de Chrome (Gemini Nano en el dispositivo).
// No requiere clave: el modelo corre en el navegador.

type LanguageModelAvailability = "unavailable" | "downloadable" | "downloading" | "available";

type LanguageModelMessage = {
  role: "system" | "user" | "assistant";
  content: string;
};

type LanguageModelExpected = {
  type: "text" | "image" | "audio";
  languages?: string[];
};

type LanguageModelCreateOptions = {
  expectedInputs?: LanguageModelExpected[];
  expectedOutputs?: LanguageModelExpected[];
  initialPrompts?: LanguageModelMessage[];
  signal?: AbortSignal;
  monitor?: (monitor: EventTarget) => void;
};

type LanguageModelPromptOptions = {
  responseConstraint?: object;
  signal?: AbortSignal;
};

interface LanguageModelSession {
  prompt(input: string, options?: LanguageModelPromptOptions): Promise<string>;
  destroy(): void;
}

interface LanguageModelFactory {
  availability(options?: LanguageModelCreateOptions): Promise<LanguageModelAvailability>;
  create(options?: LanguageModelCreateOptions): Promise<LanguageModelSession>;
}

declare const LanguageModel: LanguageModelFactory | undefined;
