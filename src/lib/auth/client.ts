"use client";

import { disableDevice } from "../push-client";
import { createAuthClient } from "@neon/auth/next";
import { PENDING_SIGN_OUT, SESSION_CHANGED_KEY, SESSION_ENDED_EVENT } from "./session-policy";

export const authClient = createAuthClient();

export async function finishSignOut(userId: string) {
  await disableDevice(userId);
  const result = await authClient.signOut({ fetchOptions: { signal: AbortSignal.timeout(15000) } });
  if (result.error) throw new Error("Sign out failed");
  try { sessionStorage.removeItem(PENDING_SIGN_OUT); } catch { /* Storage is optional. */ }
  try { localStorage.setItem(SESSION_CHANGED_KEY, crypto.randomUUID()); } catch { /* Storage is optional. */ }
  window.dispatchEvent(new Event(SESSION_ENDED_EVENT));
  window.location.replace("/auth/sign-in");
}
