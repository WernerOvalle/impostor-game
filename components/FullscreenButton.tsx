"use client";

import { useEffect, useState } from "react";

export default function FullscreenButton({ className = "" }: { className?: string }) {
  const [active, setActive] = useState(false);
  const [supported, setSupported] = useState(false);

  useEffect(() => {
    setSupported(typeof document.documentElement.requestFullscreen === "function");
    const onChange = () => setActive(document.fullscreenElement !== null);
    document.addEventListener("fullscreenchange", onChange);
    return () => document.removeEventListener("fullscreenchange", onChange);
  }, []);

  if (!supported) return null;

  const toggle = () => {
    if (document.fullscreenElement) void document.exitFullscreen().catch(() => {});
    else void document.documentElement.requestFullscreen().catch(() => {});
  };

  return (
    <button
      type="button"
      onClick={toggle}
      className={`btn-press inline-flex items-center gap-2 rounded-full border border-[#2a2a5a] bg-[#0a0a20]/80 px-4 py-2 text-xs font-bold uppercase tracking-widest text-gray-400 transition hover:border-[#4a4a8a] hover:text-white ${className}`}
    >
      <span aria-hidden>{active ? "⤡" : "⤢"}</span> {active ? "Salir" : "Pantalla completa"}
    </button>
  );
}
