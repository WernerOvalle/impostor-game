"use client";

import { useSyncExternalStore } from "react";

type NavigatorUAData = { mobile?: boolean };

/** Heurística para distinguir teléfonos de TV/PC/tablets grandes. */
export function detectPhone(): boolean {
  const uaData = (navigator as Navigator & { userAgentData?: NavigatorUAData }).userAgentData;
  if (uaData && typeof uaData.mobile === "boolean") return uaData.mobile;
  if (/iPhone|iPod|Windows Phone|Android.+Mobile|Mobi/i.test(navigator.userAgent)) return true;
  const coarse = window.matchMedia("(pointer: coarse)").matches;
  return coarse && Math.min(window.screen.width, window.screen.height) < 600;
}

const noopSubscribe = () => () => {};

/** null durante el prerender estático; true/false ya en el navegador. */
export function useIsPhone(): boolean | null {
  return useSyncExternalStore<boolean | null>(noopSubscribe, detectPhone, () => null);
}
