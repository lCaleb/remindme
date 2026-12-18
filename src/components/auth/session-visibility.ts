"use client";
import { createContext } from "react";

/** Portals also hide private content while the owning session is unverified. */
export const SessionVisibility = createContext(true);
