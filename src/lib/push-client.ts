import { SESSION_USER_HEADER } from "./auth/session-policy";

export const supported = () => window.isSecureContext && "serviceWorker" in navigator &&
  "PushManager" in window && "Notification" in window;

async function deviceRequest(userId: string, action: string, subscription?: PushSubscription | null) {
  const response = await fetch("/api/push", {
    method:"POST", cache:"no-store", signal:AbortSignal.timeout(15000),
    headers:{ [SESSION_USER_HEADER]:userId, "Content-Type":"application/json" },
    body:JSON.stringify({action,subscription}),
  });
  if (!response.ok) throw new Error("Push unavailable");
  return await response.json() as { enabled:boolean; publicKey:string | null };
}

async function current() {
  if (!supported()) return null;
  const registration = await navigator.serviceWorker.getRegistration();
  return registration ? registration.pushManager.getSubscription() : null;
}

export async function checkDevice(userId: string) {
  const subscription = await current();
  if (subscription && Notification.permission === "denied") {
    await deviceRequest(userId,"disable",subscription);
    await subscription.unsubscribe();
    return deviceRequest(userId,"check");
  }
  return deviceRequest(userId,"check",subscription);
}

export async function disableDevice(userId: string) {
  const subscription = await current();
  if (!subscription) return;
  await deviceRequest(userId,"disable",subscription);
  await subscription.unsubscribe();
}

export async function enableDevice(userId: string, publicKey: string) {
  if (await Notification.requestPermission() !== "granted") return false;
  const registration = await navigator.serviceWorker.getRegistration();
  if (!registration?.active) throw new Error("Worker unavailable");
  let subscription = await registration.pushManager.getSubscription();
  const key = subscription?.options.applicationServerKey;
  if (subscription && key && btoa(String.fromCharCode(...new Uint8Array(key)))
    .replaceAll("+","-").replaceAll("/","_").replace(/=+$/,"") !== publicKey) {
    await disableDevice(userId);
    subscription = null;
  }
  subscription ??= await registration.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:publicKey});
  return (await deviceRequest(userId,"enable",subscription)).enabled;
}
