"use client";
import { useLayoutEffect } from "react";

/** Una nueva pantalla empieza arriba; los cambios dentro de un formulario conservan su posición. */
export function useViewScroll(view: string | boolean, enabled = true) {
  useLayoutEffect(() => {
    if (enabled) window.scrollTo({ top: 0, behavior: "instant" });
  }, [view, enabled]);
}
