"use client";

import { useEffect } from "react";

export function RegisterWorker() {
  useEffect(() => {
    if (window.isSecureContext && "serviceWorker" in navigator) {
      void navigator.serviceWorker.register("/sw.js", { updateViaCache: "none" }).catch(() => {
        console.warn("La apertura sin conexión aún no está disponible.");
      });
    }
  }, []);
  return null;
}
