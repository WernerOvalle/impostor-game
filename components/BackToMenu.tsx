import Link from "next/link";

type Props = {
  /** Fijo en la esquina superior izquierda (para pantallas que no tienen barra propia). */
  floating?: boolean;
  className?: string;
};

export default function BackToMenu({ floating = false, className = "" }: Props) {
  return (
    <Link
      href="/"
      aria-label="Volver al menú"
      className={`btn-press inline-flex items-center gap-2 rounded-full border border-[#2a2a5a] bg-[#0a0a20]/80 px-4 py-2 text-xs font-bold uppercase tracking-widest text-gray-400 backdrop-blur transition hover:border-[#4a4a8a] hover:text-white ${
        floating ? "fixed left-3 top-3 z-50" : ""
      } ${className}`}
    >
      <span aria-hidden>←</span> Menú
    </Link>
  );
}
