"use client";
import { createContext } from "react";

/** Los menús de un diálogo nativo deben permanecer dentro de su capa superior. */
export const PortalContainer = createContext<HTMLElement | null>(null);
