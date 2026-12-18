import { SESSION_CHANGED_KEY, SESSION_ENDED_EVENT } from "./session-policy";

type SessionResult = { data?: { user: { id: string } } | null; error?: unknown };
/** One uncached check at a time; an event during a check invalidates its answer. */
export function watchSession({ userId, readSession, onState, onEnded }: {
  userId: string;
  readSession: () => Promise<SessionResult>;
  onState: (state: "checking" | "ready" | "failed" | "offline") => void;
  onEnded: () => void;
}) {
  let disposed = false, ended = false, inFlight = false, generation = 0;
  const end = () => {
    if (disposed || ended) return;
    ended = true; generation++;
    onState("checking");
    onEnded();
  };
  const verify = async () => {
    if (disposed || ended || inFlight || document.visibilityState === "hidden") return;
    inFlight = true;
    const stamp = generation;
    try {
      const result = await readSession();
      if (disposed || ended || stamp !== generation) return;
      if (result.error) throw new Error("Session unavailable");
      if (result.data?.user.id !== userId) { end(); return; }
      onState("ready");
    } catch { if (!disposed && !ended && stamp === generation) onState("failed"); }
    finally {
      inFlight = false;
      if (!disposed && !ended && stamp !== generation) void verify();
    }
  };
  const check = () => { generation++; onState("checking"); void verify(); };
  const hide = () => { generation++; onState("checking"); };
  const offline = () => { generation++; onState("offline"); };
  const visibility = () => { if (document.visibilityState === "hidden") hide(); else check(); };
  const storage = (event: StorageEvent) => { if (event.key === SESSION_CHANGED_KEY) end(); };
  check();
  const timer = window.setInterval(() => void verify(), 60000);
  window.addEventListener("focus", check);
  window.addEventListener("pageshow", check);
  window.addEventListener("pagehide", hide);
  window.addEventListener("offline", offline);
  window.addEventListener("online", check);
  window.addEventListener("remindme.auth.check", check);
  window.addEventListener("storage", storage);
  window.addEventListener(SESSION_ENDED_EVENT, end);
  document.addEventListener("visibilitychange", visibility);
  return () => {
    disposed = true; generation++;
    window.clearInterval(timer);
    window.removeEventListener("focus", check);
    window.removeEventListener("pageshow", check);
    window.removeEventListener("pagehide", hide);
    window.removeEventListener("offline", offline);
    window.removeEventListener("online", check);
    window.removeEventListener("remindme.auth.check", check);
    window.removeEventListener("storage", storage);
    window.removeEventListener(SESSION_ENDED_EVENT, end);
    document.removeEventListener("visibilitychange", visibility);
  };
}
