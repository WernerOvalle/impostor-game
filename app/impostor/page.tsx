import Link from "next/link";

const MODES = [
  {
    href: "/impostor/local",
    emoji: "📱",
    title: "Un teléfono",
    description: "Pásenlo de mano en mano para ver cada rol en secreto. Votan en voz alta.",
  },
  {
    href: "/impostor/host",
    emoji: "📲",
    title: "Cada quien su teléfono",
    description: "Creas una sala, los demás se unen con QR. Cada uno ve su rol y vota desde su teléfono.",
  },
];

export default function ImpostorModePage() {
  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-3xl flex-col items-center justify-center gap-8 px-4 py-16">
      <div className="text-center animate-slide-up">
        <div className="mb-3 text-6xl select-none drop-shadow-[0_0_15px_rgba(239,68,68,0.5)]">☠️</div>
        <h1
          className="text-4xl sm:text-6xl font-black uppercase tracking-widest text-red-500 text-glow-red"
          style={{ fontFamily: "var(--font-orbitron)" }}
        >
          Impostor
        </h1>
        <p className="mt-3 text-xs sm:text-sm font-semibold uppercase tracking-widest text-gray-400">¿Cómo quieren jugar?</p>
      </div>

      <div className="grid w-full grid-cols-1 gap-5 sm:grid-cols-2">
        {MODES.map((m, i) => (
          <Link
            key={m.href}
            href={m.href}
            className="card btn-press flex flex-col gap-3 rounded-3xl p-7 transition hover:border-red-500/60 hover:shadow-[0_0_40px_rgba(239,68,68,0.25)] animate-slide-up"
            style={{ animationDelay: `${0.05 * (i + 1)}s` }}
          >
            <span className="text-5xl select-none" aria-hidden>
              {m.emoji}
            </span>
            <span className="text-2xl font-black uppercase tracking-widest text-red-400" style={{ fontFamily: "var(--font-orbitron)" }}>
              {m.title}
            </span>
            <span className="text-sm text-gray-300">{m.description}</span>
          </Link>
        ))}
      </div>

      <Link href="/impostor/join" className="text-sm font-bold uppercase tracking-widest text-gray-400 underline-offset-4 hover:underline">
        ¿Te invitaron? Únete con un código
      </Link>
    </main>
  );
}
